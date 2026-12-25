---
phase: 7
order: 3
title: Break a server on purpose
type: lab
time: ~20 min
cost: ~$0.06/hour
costNote: "For the load balancer and two servers."
buildsOn: Lab 7.2
summary: Stop one of the group's servers, the same thing you did in Lab 6.4, and watch the Auto Scaling group replace it without you.
docs:
  - title: "About the health checks for your Auto Scaling group"
    url: https://docs.aws.amazon.com/autoscaling/ec2/userguide/health-checks-overview.html
  - title: "Set the health check grace period"
    url: https://docs.aws.amazon.com/autoscaling/ec2/userguide/health-check-grace-period.html
  - title: "Troubleshoot unhealthy instances"
    url: https://docs.aws.amazon.com/autoscaling/ec2/userguide/ts-as-healthchecks.html
draft: false
questions:
  - q: "You stop a server in the group. What does the group do with it?"
    options:
      - "Waits for you to start it again"
      - "Terminates it and launches a replacement"
      - "Starts it again"
      - "Removes it and lowers the desired capacity to 1"
    correct: 1
    hint: "To the group, anything that isn't running is unhealthy."
    explain: "An Auto Scaling group treats any server that isn't in the running state as unhealthy, and replaces it immediately. It doesn't restart the old one: it builds a fresh copy from the launch template."

  - q: "Every few minutes, the group terminates a server and launches a new one, over and over. The app looks fine when you test it. What's the most likely cause?"
    options:
      - "The maximum is too high"
      - "Its health check fails, though the app works"
      - "The launch template has two versions"
      - "The servers are in two zones"
    correct: 1
    hint: "What does the group listen to, once ELB health checks are on?"
    explain: "With ELB health checks on, a server the load balancer can't check is replaced after the grace period, and so is its replacement. When servers keep being replaced, check the target group's health status details first."

  - q: "In Lab 6.4, stopping <code>{{ns}}-app-1</code> left you with one server until you started it again. What's different now?"
    options:
      - "Nothing"
      - "The group launches a replacement for you"
      - "The load balancer starts the server again"
      - "The site goes down"
    correct: 1
    hint: "What does the load balancer do, and what does the group do?"
    explain: "The load balancer still routes around the broken server, as in Lab 6.4. The difference is the group: it sees it has one server instead of two, and builds another."
---

**What you'll do:** Do to one of the group's servers what you did to `{{ns}}-app-1` in Lab 6.4, and see what's different.

---

## Same test, different result

In Lab 6.4, you stopped `{{ns}}-app-1`. The load balancer routed around it, but nothing replaced it: your site ran on one server until you started it again.

Now your servers belong to an Auto Scaling group. To the group, any server that isn't **running** is **unhealthy**, and an unhealthy server gets replaced. Not restarted: replaced with a fresh one from the launch template.

## Step 1: Keep requests flowing

Open **CloudShell** and start the loop from Lab 6.4, with your load balancer's DNS name:

```bash
while true; do curl -s -m 2 http://{{ns}}-alb-1234567890.eu-west-1.elb.amazonaws.com; sleep 1; done
```

You see both zones. Note the two private IPs: you'll see a new one soon.

## Step 2: Stop a server

1. In the EC2 console, choose **Instances**. Find the group's server in `eu-west-1a` (no name, `t3.micro`, in `{{ns}}-private-a`).
2. Choose **Instance state**, **Stop instance**, and confirm.

<div class="callout break"><b>Think about it first.</b> The group wants 2 servers. It has 2, but one is stopping. What will it do?</div>

## Step 3: Watch the group

Open **Auto Scaling Groups**, select `{{ns}}-app-asg`, and open the **Activity** tab. Choose the refresh button every so often.

Within a minute, two new entries appear:

1. **Terminating EC2 instance**: the cause says the instance was taken out of service in response to an EC2 health check, because it had been stopped.
2. **Launching a new EC2 instance**: the cause says it was launched in response to an unhealthy instance needing to be replaced.

The terminating entry may say **Connection draining in progress** for a few minutes. The group is giving any requests that were already on their way to the old server time to finish.

<figure class="screenshot">
  <img
    src="/images/labs/07-03/replaced.png"
    alt="The Activity tab: the stopped instance terminated after an EC2 health check, then a new instance launched to bring capacity back to 2."
  />
</figure>

The group didn't start your stopped server again. It terminated it and built a new one, from the same launch template, in the same zone, so the servers stay spread across both.

## Step 4: Watch the visitors

Go back to CloudShell. The pattern is the same as Lab 6.4 at first:

- A few errors while the stopped server is still being sent requests.
- Then only `eu-west-1b`.

The difference comes about a minute later: `eu-west-1a` lines come back, **with a new private IP**. That's the replacement, launched by the group, registered with the target group, and passing its first health check.

<figure class="screenshot">
  <img
    src="/images/labs/07-03/new-ip.png"
    alt="CloudShell: replies from eu-west-1b only, then eu-west-1a again from a new private IP."
  />
</figure>

Stop the loop with <kbd>Ctrl</kbd> + <kbd>C</kbd>.

<div class="diagram">
  <img
    src="/images/labs/07-03/self-heal.svg"
    alt="Four stages: two healthy servers; one stops; the group terminates it and launches a new one from the launch template; two healthy servers again, one with a new IP."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">noticed, replaced and registered, without anyone logging in</div>
</div>

## What counts as broken

The group decides a server is broken in two ways:

- **EC2 health checks** (always on): the server isn't running, or AWS has found a problem with the hardware underneath it. These are replaced straight away.
- **ELB health checks** (you turned these on in Lab 7.2): the load balancer says the server is unhealthy, such as when the app has crashed but the server is still running. These are replaced once the server is past its grace period.

<div class="callout break"><b>When health checks are wrong.</b> If the load balancer's check is broken, not the app, the group still believes it. For example, if you removed the <code>{{ns}}-alb-sg</code> rule from <code>{{ns}}-app-sg</code>, every check would time out (Lab 6.3), and the group would replace every server, then every replacement, five minutes at a time. If a group keeps replacing servers that look fine, check the target group's <b>Health status details</b> before anything else.</div>

## Keep or delete

Keep everything for the next lab. If you're stopping for the day, set the group to 0 and delete the load balancer, as at the end of Lab 7.2.

## Summary

- An Auto Scaling group replaces any server that isn't running, immediately.
- It doesn't repair or restart the old server; it builds a fresh one from the launch template.
- The replacement is registered with the load balancer and gets visitors once it passes a health check.
- With ELB health checks on, a running server whose app has failed is replaced too.
- A wrong health check makes the group replace healthy servers, so check the target group's health details first.
