---
phase: 9
order: 4
title: Something is broken
type: lab
time: ~60 min
cost: ~$0.11/hour
costNote: "For the load balancer, two servers and a NAT gateway."
buildsOn: Lab 9.3
summary: A script breaks one thing in your lab at random. Find out what it was from the evidence, fix it, and see who did it.
docs:
  - title: "Troubleshoot your Application Load Balancers"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-troubleshooting.html
  - title: "Working with CloudTrail event history"
    url: https://docs.aws.amazon.com/awscloudtrail/latest/userguide/view-cloudtrail-events.html
  - title: "What is AWS CloudTrail?"
    url: https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-user-guide.html
draft: false
questions:
  - q: "You need to know who deleted a security group rule yesterday. Where do you look?"
    options:
      - "VPC Flow Logs"
      - "CloudTrail event history"
      - "The load balancer's Monitoring tab"
      - "The app's log"
    correct: 1
    hint: "Which one records changes to AWS, not traffic?"
    explain: "CloudTrail records requests made to AWS: who changed what, and when. Flow logs record traffic between machines."

  - q: "The site answers <b>503 Service Temporarily Unavailable</b> immediately. What's the most likely reason?"
    options:
      - "The security group on the servers is blocking port 80"
      - "The load balancer has no servers to send the request to"
      - "Your DNS name is wrong"
      - "The app is answering slowly"
    correct: 1
    hint: "It didn't wait for anyone. Why not?"
    explain: "A 503 comes straight back because the load balancer has nobody to ask. Check the target group for registered servers, then the Auto Scaling group for why there aren't any. A blocked server gives a 504 after ten seconds instead."

  - q: "You get a timeout with no status code at all, and the load balancer's Requests graph drops to zero. Where's the problem?"
    options:
      - "In the app"
      - "Between the load balancer and the servers"
      - "In front of the load balancer"
      - "In CloudWatch"
    correct: 2
    hint: "Did the load balancer ever see the request?"
    explain: "A status code always comes from something that received your request. No code, and no requests counted, means nothing reached the load balancer."
---

**What you'll do:** Run a script that breaks one thing in your lab and doesn't tell you what. Then find it, using what you built in this phase.

---

## This is the job

In every lab so far, you knew what was broken, because you broke it. At work, nobody tells you. You get "the site's down", and you start from there.

People who are good at this don't know more error messages than you. They work in order, and they don't change anything until they know what's wrong.

## A way to work

1. **See it yourself.** What exactly happens? An error, or nothing? How fast?
2. **Ask who sent that error.** That tells you how far the request got.
3. **Look at the evidence** for the next stop along: metrics, targets, flow logs, app logs.
4. **Say what you think is wrong, before you touch it.** If you can't, you're guessing.
5. **Change one thing,** and check that it worked.

The first two steps cut the problem in half. This is worth keeping:

<div class="diagram">
  <img
    src="/images/labs/09-04/symptoms.svg"
    alt="What you see tells you where to look. A timeout never reached the load balancer. 503 means it has no servers. 502 means the server refused. 504 means the server never answered. 200 means the app itself."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">the error tells you how far the request got</div>
</div>

## Before you start

You need everything from Lab 9.3 running: the load balancer, two healthy servers, `{{ns}}-private-nacl` with both outbound rules, and flow logs. Your site should load.

Set `ALB` in CloudShell if you've started a new session, and make sure the loop from Lab 9.1 is running, so there's traffic to look at.

## Step 1: Break something

In **CloudShell**, download the script:

```bash
curl -fsSL https://inthelab.ie/files/break-something.sh -o break-something.sh
```

You should know what a script does before you run it with your permissions. This one changes one setting, on resources whose names start with your prefix, and it can put it back. It doesn't delete anything you built. You can [read it first](/files/break-something.sh), but it lists all the possible faults, so you might prefer to read it afterwards.

```bash
bash break-something.sh {{ns}}
```

```text
Done. One thing is broken. It can take a couple of minutes to show.
Started at 14:05 UTC.
```

Make a note of the time. You'll use it at the end.

## Step 2: Find it

Wait two minutes, then:

```bash
curl -m 20 -w '\nstatus %{http_code}, %{time_total} seconds\n' $ALB
```

- `-m 20` gives up after 20 seconds.
- `-w` prints extra information at the end. `000` as a status means nothing answered.

Now work through it. Write down what you think is wrong before you open anything to change it.

<div class="callout why"><b>If you're stuck,</b> open the hints below in order. Each one gives away a little more.</div>

<details class="hint"><summary>Hint 1: how far did it get?</summary>

Compare what you saw with the diagram above. Did you get a status code? Did it come back at once, or after ten seconds?

</details>

<details class="hint"><summary>Hint 2: where's the evidence?</summary>

- **No status code:** is the load balancer's **Requests** graph still counting anything? If not, look at what's in front of it.
- **503:** open the target group's **Targets** tab. How many are there? Then look at the group's **Activity** tab.
- **504:** use the two flow log queries from Lab 9.3. Did the request arrive? Did the reply leave?

</details>

<details class="hint"><summary>Hint 3: the four possible faults</summary>

It's one of these:

- `{{ns}}-alb-sg` lost its rule for port 80 from anywhere.
- `{{ns}}-app-sg` lost its rule for port 80 from `{{ns}}-alb-sg`.
- `{{ns}}-private-nacl` lost outbound rule 110.
- `{{ns}}-app-asg` was set to a desired capacity of 0.

Which one fits everything you've seen?

</details>

## Step 3: Fix it

Fix it in the console, the way you'd fix it at work. Then check with `curl` that you get a `200`. If the group had no servers, that takes a minute or two.

Now see if you were right:

```bash
bash break-something.sh {{ns}} fix
```

It says what was broken. If you'd already fixed it, it says so. If you hadn't, it puts it back for you.

## Step 4: Who did it?

Your site works. The next question at work is always the same: what changed?

**AWS CloudTrail** keeps a record of requests made to AWS: every rule added, every server terminated, by whom and when. It's on in every account, and the last 90 days are free.

1. Copy the ID of the thing that was broken: the security group (`sg-…`) or the network ACL (`acl-…`). If it was the Auto Scaling group, skip to step 3.
2. Open **CloudTrail**, and choose **Event history**. Under **Lookup attributes**, choose **Resource name**, and paste the ID.

<figure class="screenshot">
  <img
    src="/images/labs/09-04/event-history.png"
    alt="CloudTrail event history for the load balancer's security group: RevokeSecurityGroupIngress at 02:32:18, then AuthorizeSecurityGroupIngress at 02:33:28, both by the user admin."
  />
</figure>

Each row is one request, newest first. `Revoke…Ingress` deleted an inbound rule, and `Authorize…Ingress` added one. Here the rule was deleted at 02:32:18 and put back at 02:33:28, both times by `admin`. For a network ACL, look for `DeleteNetworkAclEntry`.

New events take two or three minutes to show up.

3. To see every change to anything, choose **Read-only** instead, with the value `false`. That hides requests that only looked at something. A changed Auto Scaling group is there as `UpdateAutoScalingGroup`. There's a lot in this list, because it includes what AWS's services do for you, so use the time you noted.

4. Choose the event that broke your site, and scroll down to **Event record**. It has everything about the request, including the address it came from and exactly what it asked for.

The script used your permissions, so it says you did it. That's why people don't share users: if everyone signs in as `admin`, this list can't tell you anything.

## Step 5: Go again

Run the script again, and see if you can do it faster. There are four faults, and it picks at random. Try to get to the point where you know which of the four it is within a minute of seeing the error.

## Which tool for which question

| Question | Where to look |
|---|---|
| Is something wrong? Since when? | CloudWatch metrics and alarms |
| What did the app do? | CloudWatch Logs |
| Where did the traffic stop? | VPC Flow Logs |
| What changed, and who changed it? | CloudTrail |

## End of Phase 9

You can now find out that something is broken, where it's broken, and why, without logging in to a server.

There's one thing left to fix. By now you've created the same load balancer, and the same NAT gateway, several times by hand. In Phase 10, you'll write them down once, and AWS will build them for you.

## Summary

- Start with what you see. The status code, and how fast it came, tell you how far the request got.
- No code: before the load balancer. **503**: no servers. **502**: the server refused. **504**: no answer from the server.
- Say what's wrong before you change anything, and change one thing at a time.
- CloudTrail records who changed what. "What changed?" is often the quickest way to the answer.

## Keep or delete

Phase 10 builds its own copy of everything, so you can take this down:

1. Set `{{ns}}-app-asg` to desired, minimum and maximum `0`.
2. Delete the load balancer `{{ns}}-alb`.
3. Delete the NAT gateway `{{ns}}-nat`. When it's **Deleted**, release its Elastic IP.
4. In **CloudWatch**, delete the alarm `{{ns}}-unhealthy-servers`. In **Log Management**, delete `/{{ns}}/hello` and `/{{ns}}/flow-logs`.
5. In the VPC's **Flow logs** tab, delete `{{ns}}-flow-logs`.

Do step 5 as well as deleting the log group, or the flow log creates it again.
