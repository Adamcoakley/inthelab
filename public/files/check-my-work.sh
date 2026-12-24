#!/bin/bash
# inthelab: Lab 11.1. Checks what you built against the brief.
#
#   bash check-my-work.sh http://YOUR-LOAD-BALANCER-ADDRESS
#
# Run it in CloudShell, in eu-west-1, signed in as your IAM user.
# It only reads. It never creates, changes or deletes anything.
# It starts from the address and works out the rest, so your names don't matter.
set -uo pipefail
export AWS_PAGER="" AWS_REGION="eu-west-1" AWS_DEFAULT_OUTPUT="json"

HOST=$(echo "${1:-}" | tr 'A-Z' 'a-z' | sed -E 's#^https?://##; s#[/:].*$##')
[[ -n "$HOST" ]] || { echo "Give your site's address:  bash check-my-work.sh http://..."; exit 1; }

PASS=0; TODO=0
ok()   { PASS=$((PASS+1)); echo "  PASS  $1"; }
todo() { TODO=$((TODO+1)); echo "  TODO  $1"; echo "        $2"; }
part() { echo; echo "$1"; }

LB=$(aws elbv2 describe-load-balancers | jq -c --arg h "$HOST" '.LoadBalancers[] | select((.DNSName|ascii_downcase)==$h)')
[[ -n "$LB" ]] || { echo "No load balancer in this account and Region has the address $HOST"; exit 1; }
ARN=$(jq -r .LoadBalancerArn <<<"$LB")
VPC=$(jq -r .VpcId <<<"$LB")
TABLES=$(aws ec2 describe-route-tables --filters "Name=vpc-id,Values=$VPC")
GROUPS_JSON=$(aws ec2 describe-security-groups --filters "Name=vpc-id,Values=$VPC")

# A subnet is public if the route table it uses has a route to an internet gateway.
is_public() {
  jq -e --arg s "$1" '
    ([.RouteTables[] | select(any(.Associations[]; .SubnetId==$s))][0]
     // [.RouteTables[] | select(any(.Associations[]; .Main==true))][0])
    | any(.Routes[]; (.GatewayId // "") | startswith("igw-"))' <<<"$TABLES" >/dev/null
}

part "1. People can reach it, at one address"
SEEN=$(for _ in $(seq 12); do curl -skL -m 12 "http://$HOST" | grep -o 'ip-[0-9-]*' | head -1; done | sort -u | grep -c .)
CODE=$(curl -s -o /dev/null -m 12 -w '%{http_code}' "http://$HOST")
case "$CODE" in
  200|301|302) ok "The site answers ($CODE)" ;;
  *) todo "The site doesn't answer (got $CODE)" "Work through the table in Lab 9.4: 000, 502, 503 and 504 each point somewhere different." ;;
esac

part "2. It survives losing an Availability Zone"
ZONES=$(jq '.AvailabilityZones|length' <<<"$LB")
[[ "$ZONES" -ge 2 ]] && ok "The load balancer is in $ZONES zones" || todo "Zones the load balancer is in: $ZONES" "Lab 6.3"

TGS=$(aws elbv2 describe-target-groups --load-balancer-arn "$ARN" | jq -r '.TargetGroups[].TargetGroupArn')
HEALTHY=$(for t in $TGS; do aws elbv2 describe-target-health --target-group-arn "$t" |
  jq -r '.TargetHealthDescriptions[] | select(.TargetHealth.State=="healthy") | .Target.Id'; done | sort -u)
if [[ -n "$HEALTHY" ]]; then
  # shellcheck disable=SC2086
  SERVERS=$(aws ec2 describe-instances --instance-ids $HEALTHY | jq -c '[.Reservations[].Instances[]]')
else
  SERVERS='[]'
fi
COUNT=$(jq length <<<"$SERVERS")
SZONES=$(jq '[.[].Placement.AvailabilityZone]|unique|length' <<<"$SERVERS")
[[ "$COUNT" -ge 2 && "$SZONES" -ge 2 ]] && ok "$COUNT healthy servers, in $SZONES zones" \
  || todo "Healthy servers: $COUNT. Zones they're in: $SZONES" "You need at least two, in different zones. Labs 6.2 and 7.2"
[[ "$SEEN" -ge 2 ]] && ok "More than one server answered" \
  || todo "Different servers that answered 12 requests: $SEEN" "Are all your targets healthy? Lab 6.3"

if [[ "$COUNT" -eq 0 ]]; then
  echo; echo "Stopping here: the other checks look at healthy servers, and there aren't any yet."
  echo "Look at your target group's Targets tab, and at the table in Lab 9.4."
  exit 0
fi

part "3. A dead server is replaced without you"
# shellcheck disable=SC2086
ASGS=$(aws autoscaling describe-auto-scaling-instances --instance-ids $HEALTHY | jq -r '.AutoScalingInstances[].AutoScalingGroupName' | sort -u)
# shellcheck disable=SC2086
LOOSE=$((COUNT - $(aws autoscaling describe-auto-scaling-instances --instance-ids $HEALTHY | jq '.AutoScalingInstances|length')))
if [[ -n "$ASGS" && "$LOOSE" -eq 0 ]]; then
  ok "Every server belongs to an Auto Scaling group"
  A=$(aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names "$(head -1 <<<"$ASGS")" | jq -c '.AutoScalingGroups[0]')
  [[ $(jq .MinSize <<<"$A") -ge 2 ]] && ok "It keeps at least $(jq .MinSize <<<"$A") running" \
    || todo "Its minimum is $(jq .MinSize <<<"$A")" "With a minimum below 2, scaling in could leave you with one zone. Lab 7.2"
  [[ "$(jq -r .HealthCheckType <<<"$A")" == *ELB* ]] && ok "It uses the load balancer's health checks" \
    || todo "It only checks that the server is running" "It won't notice if the app has stopped. Turn on load balancer health checks. Lab 7.2"
else
  todo "At least one server isn't in an Auto Scaling group" "Nothing will replace it. Lab 7.2"
fi

part "4. Nobody can reach a server directly"
[[ $(jq '[.[]|select(.PublicIpAddress)]|length' <<<"$SERVERS") -eq 0 ]] && ok "No server has a public address" \
  || todo "A server has a public address" "Lab 4.2"
PUB=0; for s in $(jq -r '.[].SubnetId' <<<"$SERVERS" | sort -u); do is_public "$s" && PUB=$((PUB+1)); done
[[ "$PUB" -eq 0 ]] && ok "The servers are in private subnets" \
  || todo "Public subnets with servers in them: $PUB" "Look at the route table each subnet uses. Lab 4.2"
SRV_SG=$(jq '[.[].SecurityGroups[].GroupId]|unique' <<<"$SERVERS")
OPEN=$(jq -r --argjson g "$SRV_SG" '[.SecurityGroups[]|select(.GroupId as $i|$g|index($i))|.IpPermissions[]
  |select(any(.IpRanges[];.CidrIp=="0.0.0.0/0") or any(.Ipv6Ranges[];.CidrIpv6=="::/0"))]|length' <<<"$GROUPS_JSON")
[[ "$OPEN" -eq 0 ]] && ok "No server rule allows the whole internet" \
  || todo "A server's security group allows 0.0.0.0/0" "Use the load balancer's security group as the source. Lab 6.3"
LB_SG=$(jq '.SecurityGroups // []' <<<"$LB")
FROM=$(jq -r --argjson g "$SRV_SG" --argjson l "$LB_SG" '[.SecurityGroups[]|select(.GroupId as $i|$g|index($i))|.IpPermissions[].UserIdGroupPairs[].GroupId
  |select(. as $i|$l|index($i))]|length' <<<"$GROUPS_JSON")
[[ "$FROM" -gt 0 ]] && ok "The servers accept traffic from the load balancer's security group" \
  || todo "The servers' rules don't mention the load balancer's security group" "Lab 6.3"
EXTRA=$(jq -r --argjson l "$LB_SG" '[.SecurityGroups[]|select(.GroupId as $i|$l|index($i))|.IpPermissions[]
  |select(any(.IpRanges[];.CidrIp=="0.0.0.0/0"))|select((.FromPort==.ToPort and (.FromPort==80 or .FromPort==443))|not)]|length' <<<"$GROUPS_JSON")
[[ "$EXTRA" -eq 0 ]] && ok "The load balancer only opens web ports" \
  || todo "The load balancer has other ports open to the internet" "Only 80 and 443 should be. Lab 3.3"

part "5. You find out when it breaks"
LBDIM=${ARN#*loadbalancer/}
ALARMS=$(aws cloudwatch describe-alarms | jq --arg l "$LBDIM" '[.MetricAlarms[]
  | select(any(.Dimensions[]?; .Value==$l)) | select(.AlarmActions|any(contains(":sns:")))]')
if [[ $(jq length <<<"$ALARMS") -gt 0 ]]; then
  ok "The alarm $(jq -r '.[0].AlarmName' <<<"$ALARMS") watches this load balancer, and sends a message"
  TOPIC=$(jq -r '[.[].AlarmActions[]|select(contains(":sns:"))][0]' <<<"$ALARMS")
  CONF=$(aws sns list-subscriptions-by-topic --topic-arn "$TOPIC" | jq '[.Subscriptions[]|select(.SubscriptionArn|startswith("arn:"))]|length')
  [[ "$CONF" -gt 0 ]] && ok "Someone is subscribed to it" || todo "Nobody is subscribed to it" "Subscribe, then choose the link in the email AWS sends. Lab 9.1"
else
  todo "No alarm on this load balancer sends a message" "Lab 9.1"
fi

part "6. It doesn't waste money"
NAT=$(aws ec2 describe-nat-gateways --filter "Name=vpc-id,Values=$VPC" "Name=state,Values=available,pending" | jq '.NatGateways|length')
[[ "$NAT" -eq 0 ]] && ok "No NAT gateway" || todo "NAT gateways running: $NAT" "About 5 cents an hour each. Do your servers download anything? Lab 5.1"
EIPS=$(aws ec2 describe-addresses | jq '[.Addresses[]|select(.AssociationId==null)]|length')
[[ "$EIPS" -eq 0 ]] && ok "No unused Elastic IP addresses" || todo "Elastic IP addresses not attached to anything: $EIPS" "Release it. Lab 5.1"

echo; echo "$PASS passed, $TODO to do."
[[ "$TODO" -eq 0 ]] && echo "That meets the brief."
exit 0
