---
phase: 6
order: 4
title: Pull the plug on a zone
type: lab
time: ~25 min
cost: ~$0.06/hour
costNote: "For the load balancer and both servers."
buildsOn: Lab 6.3
summary: Stop the server in eu-west-1a while traffic is flowing, watch the load balancer route around it, and see what it can't fix on its own.
docs:
  - title: "Target health status"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/target-group-health-checks.html
  - title: "Application Load Balancers: subnets and cross-zone load balancing"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/application-load-balancers.html
  - title: "Cross-zone load balancing"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/userguide/how-elastic-load-balancing-works.html#cross-zone-load-balancing
draft: false
questions:
  - q: "After you stop <code>{{ns}}-app-1</code>, about how long does the load balancer keep trying to send it requests?"
    options:
      - "Forever, until you deregister it"
      - "About a minute, or two failed checks"
      - "Exactly five minutes"
      - "It never sends it any, because it knew in advance"
    correct: 1
    hint: "Unhealthy threshold and interval, Lab 6.3."
    explain: "With an unhealthy threshold of 2 and an interval of 30 seconds, a failing server is taken out within about a minute. In that window, a few requests can still be sent to it and fail."

  - q: "Zone a has failed and your site still works. A week later zone b has a problem too, and your site goes down. What was missing?"
    options:
      - "A third load balancer"
      - "A replacement for zone a's server"
      - "HTTPS"
      - "A bigger instance type"
    correct: 1
    hint: "What does the load balancer do about a broken server, and what doesn't it do?"
    explain: "A load balancer stops sending visitors to a broken server, but it doesn't build a new one. Until someone replaced {{ns}}-app-1, everything depended on {{ns}}-app-2. Phase 7 makes the replacement automatic."

  - q: "You start <code>{{ns}}-app-1</code> again. When does it start getting visitors?"
    options:
      - "As soon as its state is Running"
      - "Once it passes a health check"
      - "Only after you register it again"
      - "Never; stopped targets are removed for good"
    correct: 1
    hint: "Does the load balancer trust Running, or does it check for itself?"
    explain: "It's still registered in the target group, so you don't add it again. Running isn't enough: the app has to answer. A server that has just started needs one good health check. The 5 in a row are for a server that failed while it was running."
---

**What you'll do:** Keep requests flowing through your load balancer, stop the server in `eu-west-1a`, and watch what happens.

---

## Practising for a bad day

You can't switch off an AWS Availability Zone to test your setup. But from your application's point of view, losing a zone looks the same as losing every server in it. In your case, that's `{{ns}}-app-1`.

So you'll stop `{{ns}}-app-1` while requests are flowing, and watch.

## Step 1: Keep requests flowing

Open **CloudShell** and run this loop, with your load balancer's DNS name:

```bash
while true; do curl -s -m 2 http://{{ns}}-alb-1234567890.eu-west-1.elb.amazonaws.com; sleep 1; done
```

- `while true; do ...; done` repeats until you stop it.
- `-m 2` gives up on a request after 2 seconds, so one slow answer doesn't hold everything up.
- `sleep 1` waits a second between requests.

You see one line a second, from both zones:

```text
Hello from ip-10-0-2-215 (eu-west-1a)
Hello from ip-10-0-4-87 (eu-west-1b)
Hello from ip-10-0-2-215 (eu-west-1a)
```

Leave it running. You'll stop it with <kbd>Ctrl</kbd> + <kbd>C</kbd> at the end.

## Step 2: Pull the plug

In a second browser tab, open the EC2 console:

1. Select `{{ns}}-app-1`.
2. Choose **Instance state**, then **Stop instance**, and confirm.

Go back to CloudShell and watch.

<div class="callout break"><b>Think about it first.</b> The load balancer checks each server every 30 seconds, and takes it out after 2 failures. What will you see in the loop while that happens?</div>

For a short while, some requests are still sent to `{{ns}}-app-1` as it shuts down. Those come back as an error instead of the hello line: an HTML page with **502 Bad Gateway** in it. A **502** is the load balancer telling you it passed the request on, and the server behind it didn't give a proper answer.

Then the errors stop, and every line comes from `eu-west-1b`:

```text
Hello from ip-10-0-4-87 (eu-west-1b)
Hello from ip-10-0-4-87 (eu-west-1b)
Hello from ip-10-0-4-87 (eu-west-1b)
```

<figure class="screenshot">
  <img
    src="/images/labs/06-04/only-zone-b.png"
    alt="CloudShell: the loop shows replies from both zones, then a few 502 Bad Gateway pages, then replies only from eu-west-1b."
  />
</figure>

Your site stayed up, with half its servers gone.

## Step 3: What the load balancer saw

Choose **Target Groups**, select `{{ns}}-app-tg`, and open the **Targets** tab.

<figure class="screenshot">
  <img
    src="/images/labs/06-04/app-1-out.png"
    alt="The Targets tab: {{ns}}-app-1 is no longer healthy because it's stopped, and {{ns}}-app-2 is Healthy."
  />
</figure>

`{{ns}}-app-2` is **Healthy**. `{{ns}}-app-1` is **Unused**, and the **Health status details** say why: the target is in the stopped state. The load balancer only sends visitors to healthy targets.

<div class="diagram">
  <img
    src="/images/labs/06-04/zone-down.svg"
    alt="Zone a is down: app-1 is stopped, so its target is Unused. The load balancer sends every request to app-2 in zone b."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">the load balancer routes around the broken zone</div>
</div>

Two things made this work:

- **Health checks** noticed `{{ns}}-app-1` had stopped answering and took it out.
- **Cross-zone load balancing.** The load balancer's node in zone a can send requests to servers in zone b, and the other way round. It's switched on by default for Application Load Balancers. Without it, each node would only use servers in its own zone.

If a whole zone failed, the load balancer's own node in that zone would go too. AWS handles that part: it stops handing out the address of a node that isn't working, so visitors only reach the healthy ones.

## Step 4: Bring it back

1. In the EC2 console, select `{{ns}}-app-1`, then choose **Instance state**, **Start instance**.

Watch the loop. The app starts as soon as the server boots, and `eu-west-1a` lines come back within a minute or two.

That's quicker than the two and a half minutes you waited in Lab 6.3. A server that has just started counts as **Initial**, like a new one, and only has to pass **one** check. The 5 checks in a row are for a server that was running and failed: the load balancer is more careful about trusting that one again.

You didn't register `{{ns}}-app-1` again. Stopping a server doesn't remove it from the target group, and it keeps the same private IP.

Stop the loop with <kbd>Ctrl</kbd> + <kbd>C</kbd>.

## What it didn't fix

Look back at what happened while `{{ns}}-app-1` was stopped. The load balancer stopped sending it visitors, but nothing **replaced** it. If this had been a real failure, your site would have been running on one server until somebody noticed, launched a new one, and registered it.

- If `{{ns}}-app-2` had then had a problem, the site would have gone down.
- If lots of visitors had arrived, one server would have had to handle all of them.

A load balancer routes around broken servers. It doesn't build new ones. That's the next phase: an **Auto Scaling group** that notices a missing server and launches a replacement on its own.

## End of Phase 6

You have:

- Public and private subnets in two Availability Zones.
- A server in each zone, built from the same AMI.
- One public address in front of both, which checks their health and routes around failures.
- Servers that only accept traffic from the load balancer.

## Keep or delete

The load balancer is charged by the hour, so delete it now:

1. Choose **Load Balancers**, select `{{ns}}-alb`, then **Actions**, **Delete load balancer**. Type `confirm` and choose **Delete**.

Keep the target group, `{{ns}}-alb-sg` and the rule in `{{ns}}-app-sg`: they're free, and Phase 7 uses them. Stop both servers (**Instance state**, **Stop instance**). In Phase 7, an Auto Scaling group takes over from them.

## Summary

- Losing a zone looks like losing every server in it, so you can practise by stopping them.
- The load balancer takes a broken server out within about a minute; a few requests can fail before then (502 Bad Gateway).
- Cross-zone load balancing lets each load balancer node use servers in every zone.
- A server that starts again needs one good health check before it gets visitors; one that failed while running needs five in a row.
- A load balancer routes around failures, but doesn't replace what failed.
