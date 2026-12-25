---
phase: 7
order: 4
title: More servers when it's busy
type: lab
time: ~45 min
cost: ~$0.08/hour
costNote: "At the busiest, with the load balancer and four servers."
buildsOn: Lab 7.3
summary: Add a target tracking policy, send a burst of requests from CloudShell, and watch the group grow to its maximum and shrink back.
docs:
  - title: "Target tracking scaling policies for Amazon EC2 Auto Scaling"
    url: https://docs.aws.amazon.com/autoscaling/ec2/userguide/as-scaling-target-tracking.html
  - title: "Create a target tracking scaling policy"
    url: https://docs.aws.amazon.com/autoscaling/ec2/userguide/policy_creating.html
  - title: "CloudWatch metrics for your Application Load Balancer"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-cloudwatch-metrics.html
draft: false
questions:
  - q: "What does a target tracking policy with <b>request count per target</b> and a target of <b>1000</b> try to do?"
    options:
      - "Allow exactly 1,000 requests, then block the rest"
      - "Keep each server near 1,000 requests a minute"
      - "Launch 1,000 servers"
      - "Restart a server after 1,000 requests"
    correct: 1
    hint: "Think of a thermostat."
    explain: "Target tracking works like a thermostat: you set the value you want, and the group adds servers when the metric is above it and removes them when it's well below."

  - q: "Requests are far above the target, but the group stops at 4 servers. Why?"
    options:
      - "The policy is broken"
      - "4 is the maximum you set for the group"
      - "Each zone can only hold 2 servers"
      - "The load balancer can only handle 4"
    correct: 1
    hint: "Lab 7.2, Step 4."
    explain: "The maximum is a hard ceiling. That's the point of it: a bug or a flood of traffic can't launch an unlimited number of servers on your bill."

  - q: "You stop sending requests. How quickly does the group go back to 2?"
    options:
      - "Instantly"
      - "Within a minute"
      - "After about 15 quiet minutes"
      - "Never; you have to do it by hand"
    correct: 2
    hint: "Scaling out is quick. Is scaling in?"
    explain: "Target tracking scales in more cautiously than it scales out, so a short quiet spell doesn't remove servers you're about to need. It only goes down to the minimum, 2."
---

**What you'll do:** Tell the group to add servers when they get busy, then make them busy.

---

## The number of servers you need changes

Your group keeps 2 servers. That's right for a quiet day. But visitors don't arrive evenly: a busy hour might need twice as many servers, and a quiet night half as many.

You could pick a number big enough for the busiest hour and pay for it all the time. Or the group can change the number for you.

## Target tracking

A **scaling policy** tells the group when to change its desired capacity. The simplest kind is **target tracking**: you choose a measurement and the value you'd like it to stay near, and the group does the rest, like a thermostat.

For a website, a good measurement is **requests per server**. The load balancer counts every request, and divides by the number of healthy servers. If each server is getting more than you want, the group adds servers; if they're getting much less, it removes some.

<div class="diagram">
  <img
    src="/images/labs/07-04/scaling.svg"
    alt="Requests per server rise above the target, so the group grows from 2 to 4 servers (its maximum). When requests drop, it waits, then shrinks back to 2 (its minimum)."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">out quickly when busy; in slowly when quiet; always between the minimum and maximum</div>
</div>

The measurements come from **Amazon CloudWatch**, the AWS service that collects numbers (called **metrics**) from your resources. You'll use it properly in Phase 9; here, the policy sets up what it needs for you.

## Step 1: Add the policy

1. Open **Auto Scaling Groups**, select `{{ns}}-app-asg`, and open the **Automatic scaling** tab.
2. Under **Dynamic scaling policies**, choose **Create dynamic scaling policy**.
3. **Policy type:** **Target tracking scaling**
4. **Scaling policy name:** `requests-per-server`
5. **Metric type:** **Application Load Balancer request count per target**
6. **Target group:** `{{ns}}-app-tg`
7. **Target value:** `1000`. Aim for about 1,000 requests per server per minute.
8. **Instance warmup:** leave `300` seconds. New servers aren't counted in the average until they've had five minutes to start, so the group doesn't panic and add even more while the first ones boot.
9. Choose **Create**.

<figure class="screenshot">
  <img
    src="/images/labs/07-04/policy.png"
    alt="A target tracking policy: Application Load Balancer request count per target, target group {{ns}}-app-tg, target value 1000."
  />
</figure>

## Step 2: Look at what it created

Open **CloudWatch** (search for it at the top of the console), then choose **Alarms**, **All alarms**.

There are two new alarms, with names starting `TargetTracking-{{ns}}-app-asg-`:

- One ending in **AlarmHigh**: it goes off when requests per server stay above 1,000 for 3 minutes, and tells the group to add servers.
- One ending in **AlarmLow**: it goes off when they stay below 900 for 15 minutes, and tells the group to remove servers.

<figure class="screenshot">
  <img
    src="/images/labs/07-04/alarms.png"
    alt="Two CloudWatch alarms created by the target tracking policy: AlarmHigh and AlarmLow."
  />
</figure>

Their state may say **Insufficient data** at first: they haven't been watching long enough to decide.

The policy made these for you. Don't edit them: the group manages them, and changes would be overwritten.

## Step 3: Make it busy

Open **CloudShell**. Store your DNS name in a variable so you don't have to type it again:

```bash
ALB=http://{{ns}}-alb-1234567890.eu-west-1.elb.amazonaws.com
```

Then start four loops in the background, each sending requests as fast as it can:

```bash
for n in 1 2 3 4; do (while true; do curl -s -o /dev/null $ALB; done) & done
```

- `( ... ) &` runs each loop in the background, so you get your prompt back.
- `-o /dev/null` throws the replies away; you only want the load.

That's thousands of requests a minute, far more than 1,000 per server.

<div class="callout break"><b>Think about it first.</b> The group has a maximum of 4. What will it do when 4 servers still aren't enough to get down to 1,000 each?</div>

## Step 4: Watch it grow

In the console, go back to `{{ns}}-app-asg` and open the **Activity** tab. Refresh every minute or so.

After about five minutes, **AlarmHigh** goes off, and an entry appears: **Launching a new EC2 instance**, with a cause mentioning the alarm and the policy, and the desired capacity changing from 2 to 4.

<figure class="screenshot">
  <img
    src="/images/labs/07-04/scale-out.png"
    alt="The Activity tab: new instances launched because the AlarmHigh alarm triggered the target tracking policy, raising desired capacity from 2 to 4."
  />
</figure>

It stops at 4, even though the load is still too much for 4 servers. That's your maximum doing its job: however busy it gets, the group won't launch a fifth server. On a real site you'd choose a maximum you can afford, and look at why you're hitting it.

Check the target group's **Targets** tab: four servers, two in each zone, all **Healthy** within a minute or two. The Activity tab says **Waiting for instance warmup** for five minutes: that's the warmup you left at 300 seconds.

## Step 5: Let it calm down

Stop the loops in CloudShell:

```bash
kill $(jobs -p)
```

- `jobs -p` lists the background jobs this terminal started.
- `kill` stops them.

Now wait. Scaling in is slower than scaling out on purpose: the group only removes servers once requests have stayed low for a while, about 15 minutes, so a short quiet spell doesn't take away servers you're about to need.

Then **AlarmLow** goes off, and the **Activity** tab shows **Terminating EC2 instance** entries. It goes down one step at a time, from 4 to 3 and then to 2. Never below: that's the minimum.

<figure class="screenshot">
  <img
    src="/images/labs/07-04/scale-in.png"
    alt="The Activity tab: instances terminated because the AlarmLow alarm triggered the policy, lowering desired capacity from 4 to 3."
  />
</figure>

## Keep or delete

The rest of this phase doesn't need these servers, but Phase 8 does. Don't delete the group. Set it to zero instead:

1. Select `{{ns}}-app-asg`, choose **Edit** under **Group details**.
2. Set **Desired capacity**, **Min desired capacity** and **Max desired capacity** to `0`, and choose **Update**. The group terminates its servers.

Next, delete the scaling policy. It counts requests on this exact load balancer. With a new one it would do nothing, and you wouldn't see an error.

1. On the group's **Automatic scaling** tab, tick `requests-per-server`.
2. Choose **Actions**, **Delete**, and confirm. Its two alarms go with it.

Then delete the load balancer (**Load Balancers**, `{{ns}}-alb`, **Actions**, **Delete load balancer**). The launch template and target group are free to keep.

Phases 8 and 9 don't need a scaling policy: two servers are enough for them. If you want it back, repeat Step 1 once you have a new load balancer.

## Summary

- A target tracking policy keeps a metric near a value by changing the group's desired capacity.
- Requests per server is a good metric for a website behind a load balancer.
- The policy creates its own CloudWatch alarms: one to scale out, one to scale in.
- Scaling out is quick; scaling in waits until traffic has stayed low.
- The minimum and maximum always win.
