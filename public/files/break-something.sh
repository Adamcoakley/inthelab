#!/bin/bash
# inthelab: Lab 9.4. Breaks ONE thing in your lab, at random, and doesn't say what.
#
#   bash break-something.sh NAME          break something
#   bash break-something.sh NAME answer   say what it was
#   bash break-something.sh NAME fix      put it back
#
# NAME is the prefix you use for your resources, like "inthelab" in inthelab-vpc.
# Run it in CloudShell, in eu-west-1, signed in as your IAM user.
#
# It only touches resources named NAME-app-sg, NAME-alb-sg, NAME-private-nacl
# and NAME-app-asg. It never deletes a resource: it changes one setting, and
# "fix" changes it back.
set -euo pipefail
export AWS_PAGER="" AWS_REGION="eu-west-1"

N="${1:-}"
ACTION="${2:-break}"
STATE="$HOME/.inthelab-broken"

if [[ ! "$N" =~ ^[a-z0-9-]+$ ]]; then
  echo "Give the prefix you use for your resources, for example:  bash break-something.sh inthelab"
  exit 1
fi

stop() { echo "$1"; exit 1; }

sg() {
  aws ec2 describe-security-groups --filters "Name=group-name,Values=$N-$1" \
    --query 'SecurityGroups[0].GroupId' --output text
}
nacl() {
  aws ec2 describe-network-acls --filters "Name=tag:Name,Values=$N-private-nacl" \
    --query 'NetworkAcls[0].NetworkAclId' --output text
}

# Each fault has a way to break it, a way to fix it, and an answer.
break_1() { aws ec2 revoke-security-group-ingress --group-id "$APP" --protocol tcp --port 80 --source-group "$ALB"; }
fix_1()   { aws ec2 authorize-security-group-ingress --group-id "$APP" --protocol tcp --port 80 --source-group "$ALB"; }
say_1()   { echo "$N-app-sg lost its rule allowing port 80 from $N-alb-sg."; }

break_2() { aws ec2 revoke-security-group-ingress --group-id "$ALB" --protocol tcp --port 80 --cidr 0.0.0.0/0; }
fix_2()   { aws ec2 authorize-security-group-ingress --group-id "$ALB" --protocol tcp --port 80 --cidr 0.0.0.0/0; }
say_2()   { echo "$N-alb-sg lost its rule allowing port 80 from anywhere."; }

break_3() { aws ec2 delete-network-acl-entry --network-acl-id "$ACL" --egress --rule-number 110; }
fix_3()   { aws ec2 create-network-acl-entry --network-acl-id "$ACL" --egress --rule-number 110 --protocol tcp --port-range From=1024,To=65535 --cidr-block 0.0.0.0/0 --rule-action allow; }
say_3()   { echo "$N-private-nacl lost outbound rule 110, which lets replies out on ports 1024 to 65535."; }

break_4() { aws autoscaling update-auto-scaling-group --auto-scaling-group-name "$N-app-asg" --min-size 0 --desired-capacity 0; }
fix_4()   { aws autoscaling update-auto-scaling-group --auto-scaling-group-name "$N-app-asg" --min-size 2 --desired-capacity 2; }
say_4()   { echo "$N-app-asg was set to a minimum and desired capacity of 0, so it terminated every server."; }

APP=$(sg app-sg); ALB=$(sg alb-sg); ACL=$(nacl)
[[ "$APP" == sg-* && "$ALB" == sg-* ]] || stop "Can't find $N-app-sg and $N-alb-sg. Check the prefix."
[[ "$ACL" == acl-* ]] || stop "Can't find $N-private-nacl. You make it in Lab 9.3."

case "$ACTION" in
  break)
    [[ ! -f "$STATE" ]] || stop "Something is already broken. Find it, or run:  bash break-something.sh $N fix"
    PICK="${FAULT:-$((RANDOM % 4 + 1))}"
    "break_$PICK" > /dev/null || stop "Nothing was changed. Is your lab set up as it was at the end of Lab 9.3?"
    echo "$PICK" > "$STATE"
    echo "Done. One thing is broken. It can take a couple of minutes to show."
    echo "Started at $(date -u +%H:%M) UTC."
    ;;
  answer)
    [[ -f "$STATE" ]] || stop "Nothing is broken by this script."
    "say_$(cat "$STATE")"
    ;;
  fix)
    [[ -f "$STATE" ]] || stop "Nothing is broken by this script."
    PICK=$(cat "$STATE")
    "say_$PICK"
    if "fix_$PICK" > /dev/null 2>&1; then echo "It's fixed."; else echo "It was already fixed. Well found."; fi
    rm -f "$STATE"
    ;;
  *) stop "Use: bash break-something.sh $N [answer|fix]" ;;
esac
