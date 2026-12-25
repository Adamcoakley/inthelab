---
phase: 9
order: 3
title: Where did the traffic stop?
type: lab
time: ~45 min
cost: ~$0.11/hour
costNote: "For the load balancer, two servers and a NAT gateway. Flow logs cost about $0.57 per GB, and this lab makes a few MB."
buildsOn: Lab 9.2
summary: Turn on VPC Flow Logs, break the network in a way no server can tell you about, and find the exact point where traffic is dropped.
docs:
  - title: "Logging IP traffic using VPC Flow Logs"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/flow-logs.html
  - title: "Flow log records"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/flow-log-records.html
  - title: "Flow log record examples"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/flow-logs-records-examples.html
  - title: "Control subnet traffic with network access control lists"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/vpc-network-acls.html
draft: false
questions:
  - q: "What does a flow log record tell you?"
    options:
      - "The full contents of every request"
      - "Who talked to whom, and if it was allowed"
      - "Which user signed in to the server"
      - "How long the app took to answer"
    correct: 1
    hint: "It's like a phone bill, not a recording."
    explain: "A flow log has addresses, ports, how much was sent, and ACCEPT or REJECT. It never contains what was said."

  - q: "The request to port 80 is <b>ACCEPT</b> and the reply from port 80 is <b>REJECT</b>. What's blocking it?"
    options:
      - "The security group, because it has no outbound rule for the reply"
      - "The network ACL, because it checks replies separately"
      - "The app, because it isn't running"
      - "The route table"
    correct: 1
    hint: "Which of the two firewalls remembers connections?"
    explain: "A security group is stateful: if it let the request in, it lets the reply out. A network ACL is stateless and checks each direction on its own. Accepted in and rejected out means the network ACL."

  - q: "In Lab 9.1 you deleted the port 80 rule from {{ns}}-app-sg. What would the flow log have shown?"
    options:
      - "The request ACCEPT, the reply REJECT"
      - "The request REJECT, and no reply at all"
      - "Nothing, because security groups don't appear in flow logs"
      - "Both ACCEPT"
    correct: 1
    hint: "Could the server reply to something it never received?"
    explain: "The security group stops the request at the server's network interface, so it's logged as REJECT. The app never saw it, so there's no reply to log."
---

**What you'll do:** Turn on a record of every connection in your VPC, then use it to find a fault that metrics and app logs can't explain.

---

## When the app has nothing to say

In Lab 9.1 a missing rule stopped requests reaching your servers. Think about what each tool could tell you:

- **Metrics** said the load balancer got no answer.
- **The app's log** would have said nothing at all. No request arrived, so there was nothing to write down.

Neither says where the traffic stopped. When you worked through this in Lab 3.3, you checked each stop by hand: route table, network ACL, security group. That's fine for one server. **VPC Flow Logs** can tell you directly.

A flow log records each connection to and from the network interfaces in your VPC: who, to whom, which ports, and whether it was **accepted** or **rejected**. It's like an itemised phone bill. You can see who called whom and whether they got through, but not what they said.

## Step 1: Turn it on

1. In the VPC console, choose **Your VPCs**, and select `{{ns}}-vpc`.
2. Choose **Actions**, then **Create flow log**.
3. **Name:** `{{ns}}-flow-logs`
4. **Filter:** **All**. You want both accepted and rejected traffic, to compare them.
5. **Maximum aggregation interval:** **1 minute**. Connections are grouped before they're written, and ten minutes is a long time to wait.
6. **Destination:** **Send to CloudWatch Logs**
7. **Destination log group:** type `/{{ns}}/flow-logs`, then choose **Use: "/{{ns}}/flow-logs"** in the list that opens.
8. **Service access:** **Create and use a new service role**. **Service role name:** `{{ns}}-flow-logs-role`. Writing logs needs permission, even for AWS's own services.
9. Leave the rest, and choose **Create flow log**.

<figure class="screenshot">
  <img
    src="/images/labs/09-03/create-flow-log.png"
    alt="Creating a flow log: filter All, interval 1 minute, log group /{{ns}}/flow-logs, and a new service role."
  />
</figure>

It starts now. It can't tell you about anything that happened before you turned it on, which is why companies leave it running.

While you're waiting, check that your loop from Lab 9.1 is still going in CloudShell. If the session has ended, set `ALB` and start it again.

## Step 2: Break it

This time, a security review says the private subnets need their own network ACL. Someone writes one: web traffic in, HTTPS out. It sounds sensible.

1. In the VPC console, choose **Network ACLs**, then **Create network ACL**. **Name:** `{{ns}}-private-nacl`. **VPC:** `{{ns}}-vpc`.
2. Select it, and edit its **Inbound rules**:

| Rule number | Type | Port range | Source | Allow/Deny |
|---|---|---|---|---|
| `100` | HTTP (80) | 80 | `10.0.0.0/16` | Allow |
| `110` | Custom TCP | `1024-65535` | `0.0.0.0/0` | Allow |

Rule 100 is requests from the load balancer. Rule 110 is replies to connections your servers start themselves, such as sending logs.

3. Edit its **Outbound rules**:

| Rule number | Type | Port range | Destination | Allow/Deny |
|---|---|---|---|---|
| `100` | HTTPS (443) | 443 | `0.0.0.0/0` | Allow |

4. In **Subnet associations**, choose **Edit subnet associations**, tick `{{ns}}-private-a` and `{{ns}}-private-b`, and save.

Now open your site. It waits 10 seconds, then shows **504 Gateway Time-out**.

You may have spotted the mistake already: you made the same one in Lab 3.5. Pretend you haven't, and that all you know is the 504.

## Step 3: Same symptom, different cause

It looks exactly like Lab 9.1. The load balancer's graphs look the same too: **ELB 504s** going up, **Target 5XXs** with no data. So check what was wrong last time.

Open `{{ns}}-app-sg`. The rule for port 80 from `{{ns}}-alb-sg` is there. It isn't that.

This is where people start guessing, and changing things to see if they help. Don't. Look at the evidence first.

## Step 4: Ask the network

Wait about six minutes after breaking it. The new rules take up to a minute to reach every server, and you want five minutes of traffic from after that.

Open **CloudWatch**, **Logs**, **Log Management**, choose `/{{ns}}/flow-logs`, then **View in Logs Insights**.

**Did the request arrive?** Requests go **to** port 80:

```text
SOURCE "/{{ns}}/flow-logs" START=-300s END=0s
| filter dstPort = 80 and srcAddr like "10.0." and dstAddr like "10.0."
| stats count(*) as records by srcAddr, dstAddr, action
```

- `srcAddr` and `dstAddr` are the source and destination addresses. `srcPort` and `dstPort` are their ports.
- Both addresses start with `10.0.`, so this is only traffic inside your VPC.
- `stats count(*) ... by` counts the records for each combination, instead of listing them all.

<figure class="screenshot">
  <img
    src="/images/labs/09-03/requests.png"
    alt="Requests to port 80, from the load balancer's addresses to the servers: every row says ACCEPT."
  />
</figure>

Every row says **ACCEPT**. The addresses starting `10.0.1.` and `10.0.3.` are the load balancer, in the public subnets. `10.0.2.` and `10.0.4.` are your servers. The requests arrive.

**Did the reply leave?** Replies come **from** port 80. Change `dstPort` to `srcPort`:

```text
SOURCE "/{{ns}}/flow-logs" START=-300s END=0s
| filter srcPort = 80 and srcAddr like "10.0." and dstAddr like "10.0."
| stats count(*) as records by srcAddr, dstAddr, action
```

<figure class="screenshot">
  <img
    src="/images/labs/09-03/replies.png"
    alt="Replies from port 80, from the servers to the load balancer: every row says REJECT."
  />
</figure>

**REJECT.** Your app got the request, and answered it. The answer was stopped on its way out.

<div class="diagram">
  <img
    src="/images/labs/09-03/flow-evidence.svg"
    alt="The flow log shows both halves. The request to port 80 is ACCEPT; the reply from port 80 to a high port is REJECT, stopped by the network ACL on its way out of the subnet."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">accepted in, rejected out: that can only be a network ACL</div>
</div>

<div class="callout break"><b>Think about it first.</b> Two things can reject traffic: a security group and a network ACL. How do you know which one it was?</div>

A security group remembers connections. If it lets a request in, it always lets the reply out. So a request that's accepted with a reply that's rejected can't be the security group. It has to be the network ACL, which checks every packet on its own.

You found that without opening either of them. Now you know which one to open.

## Step 5: Fix it

Replies go to **ephemeral ports**, the high-numbered port the load balancer picked for each connection. The network ACL needs to let them out.

1. Edit the **Outbound rules** of `{{ns}}-private-nacl`, and add:

| Rule number | Type | Port range | Destination | Allow/Deny |
|---|---|---|---|---|
| `110` | Custom TCP | `1024-65535` | `0.0.0.0/0` | Allow |

<figure class="screenshot">
  <img
    src="/images/labs/09-03/nacl-fixed.png"
    alt="The network ACL's outbound rules after the fix: 100 allows HTTPS, 110 allows ports 1024 to 65535."
  />
</figure>

The site loads again straight away. If you run the second query in a few minutes, the replies say **ACCEPT**.

## Reading a rejection

| Request in | Reply out | What it means |
|---|---|---|
| REJECT | nothing | A security group or network ACL stopped it on the way in |
| ACCEPT | REJECT | A network ACL stopped the reply |
| ACCEPT | ACCEPT | The network is fine. Look at the app |
| nothing | nothing | It never got there. Look at the route, or whatever comes before |

## Strangers at the door

Try one more query:

```text
SOURCE "/{{ns}}/flow-logs" START=-3600s END=0s
| filter action = "REJECT" and srcAddr not like "10.0."
| stats count(*) as records by dstPort
| sort records desc
| limit 10
```

In the first five minutes after we turned ours on, it had nearly 400 rejected records, on dozens of different ports.

One of them isn't what it looks like. If port `766` is near the top, that's AWS: its own health checkers, from addresses starting `15.177.`, trying your load balancer. It's harmless.

The rest are strangers' computers, trying addresses at random to see what answers. It happens to every public address on the internet, all day, and it isn't about you. Your security groups drop all of it. It's a good reason not to open a port you don't need.

## Keep or delete

Keep everything for Lab 9.4, including `{{ns}}-private-nacl`. If you're stopping for the day, set `{{ns}}-app-asg` to 0, delete `{{ns}}-alb`, then delete `{{ns}}-nat` and release its Elastic IP. The flow log can stay: with nothing running, there's almost nothing to record.

## Summary

- A flow log records who connected to whom, on which ports, and whether it was accepted or rejected. It doesn't record what was sent.
- The same error can have different causes. Compare the request with the reply to see which half failed.
- Accepted in and rejected out means a network ACL, because security groups remember connections.
- Look at the evidence before you change anything.
