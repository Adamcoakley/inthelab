---
phase: 9
order: 1
title: Tell me when it breaks
type: lab
time: ~40 min
cost: ~$0.06/hour
costNote: "For the load balancer and two servers. The alarm and emails are free at this size."
buildsOn: Lab 7.4
summary: Read your load balancer's graphs, create an alarm that emails you, then break the site and see what the graphs can and can't tell you.
docs:
  - title: "What is Amazon CloudWatch?"
    url: https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/WhatIsCloudWatch.html
  - title: "Using Amazon CloudWatch alarms"
    url: https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/AlarmThatSendsEmail.html
  - title: "CloudWatch metrics for your Application Load Balancer"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-cloudwatch-metrics.html
draft: false
questions:
  - q: "What are the three states of a CloudWatch alarm?"
    options:
      - "On, off and paused"
      - "OK, In alarm and Insufficient data"
      - "Healthy, unhealthy and draining"
      - "Low, medium and high"
    correct: 1
    hint: "A new alarm starts in the third one, because it hasn't seen any numbers yet."
    explain: "OK means the number is on the right side of the line, In alarm means it has crossed it, and Insufficient data means there aren't enough measurements to say."

  - q: "You created the alarm and it went to <b>In alarm</b>, but no email arrived. What's the most likely reason?"
    options:
      - "Alarms only send emails once a day"
      - "You never confirmed the email subscription"
      - "The load balancer blocks email"
      - "The alarm needs a security group rule for port 25"
    correct: 1
    hint: "AWS won't email an address until its owner agrees."
    explain: "An email subscription stays pending until someone opens the first email and confirms it. Until then the topic has nobody to send to. Check your spam folder too."

  - q: "A security group rule is missing, so every server fails its health check. The Auto Scaling group replaces them. What happens?"
    options:
      - "The new servers work, because they're new"
      - "The group deletes the security group"
      - "The new servers fail their checks too"
      - "The load balancer adds the missing rule"
    correct: 2
    hint: "What do the old and new servers have in common?"
    explain: "New servers get the same security group, so they fail the same way. Replacing servers only helps when the server is the problem. When every replacement fails, look at what they share."
---

**What you'll do:** Look at the numbers AWS already collects about your site, and create an alarm that emails you when it breaks. Then break it.

---

## You're the monitoring

So far, you've found out that something was broken by looking at it. You opened the page, and it didn't load. That only works while you're looking.

A real site breaks at four in the morning. You want to hear about it from a machine, not from a customer, and you want to know where to start.

**Amazon CloudWatch** does that. In Lab 7.4 the scaling policy used it for you. It has three parts you'll use in this phase:

- **Metrics:** numbers measured over time, such as "requests per minute". This lab.
- **Alarms:** a line drawn on a metric, and what to do when it's crossed. This lab.
- **Logs:** the lines of text your programs write. Lab 9.2.

## Bring your site back

If you deleted the load balancer and set your group to 0 after Phase 8:

1. Create the load balancer again: follow Step 3 of Lab 6.3. An HTTP listener is enough for this phase.
2. Open **Auto Scaling Groups**, select `{{ns}}-app-asg`, choose **Edit** under **Group details**, set desired `2`, minimum `2` and maximum `4`, and choose **Update**.

Wait until the target group shows two **Healthy** servers.

Then give it some visitors. In **CloudShell**, put your own DNS name in the first line:

```bash
ALB=http://{{ns}}-alb-1234567890.eu-west-1.elb.amazonaws.com
(while true; do curl -s -o /dev/null -m 20 $ALB; sleep 1; done) &
```

That's one request a second, in the background. `-m 20` tells curl to give up after 20 seconds, so it carries on when the site is broken.

## Step 1: Look at what's already measured

1. In the EC2 console, choose **Load Balancers** and open `{{ns}}-alb`.
2. Open the **Monitoring** tab.

You didn't set any of this up. AWS measures every load balancer, once a minute, and keeps the numbers for you.

There are a lot of graphs. Four are worth knowing:

- **Requests:** how many arrived. A sudden drop to zero is as worrying as a spike.
- **Target Response Time:** how long your servers took to answer.
- **Target 5XXs:** errors your **app** sent. A **5XX** is any status code from 500 to 599: they all mean "the server failed".
- **ELB 5XXs:** errors the **load balancer** sent, because it couldn't get an answer from a server. Below it, **502s**, **503s** and **504s** each have their own graph.

That difference is worth remembering. Target errors mean your app is running, and failing. ELB errors mean the load balancer couldn't reach a working server.

The error graphs say **No data available**. That's good news: there haven't been any.

## Step 2: Create an alarm

You could stare at the graphs. Instead, tell CloudWatch what "broken" looks like.

<div class="diagram">
  <img
    src="/images/labs/09-01/alarm-path.svg"
    alt="The load balancer reports how many servers are unhealthy. CloudWatch keeps the number, and when it reaches 1 the alarm goes off and sends a message to an SNS topic, which emails you."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">a number crosses a line, and you get an email</div>
</div>

1. Open **CloudWatch**, choose **Alarms**, then **Create alarm**.
2. Leave **Metrics** and **Classic**, and choose **Select metric**.
3. Choose **ApplicationELB**, then **Per AppELB, per TG Metrics**. (TG is target group.)
4. Search for `UnHealthyHostCount` and press <kbd>Enter</kbd>, then do the same with `{{ns}}-alb`. Tick the one for your load balancer.

<figure class="screenshot">
  <img
    src="/images/labs/09-01/metric.png"
    alt="The metrics filtered by UnHealthyHostCount and {{ns}}-alb: two load balancers with that name are listed, and the current one is ticked."
  />
</figure>

<div class="callout break"><b>More than one in the list?</b> Metrics outlive the thing they measured, so load balancers you've deleted are still here. The code at the end of the name tells them apart. It's the last part of the <b>Load balancer ARN</b> on your load balancer's page.</div>

5. Choose **Select metric**.
6. **Statistic:** **Maximum**. Each minute has several measurements. You want the worst one, not the average.
7. **Period:** **1 minute**
8. **Whenever UnHealthyHostCount is:** **Greater/Equal**, **than** `1`
9. Choose **Next**.

<figure class="screenshot">
  <img
    src="/images/labs/09-01/conditions.png"
    alt="The alarm's conditions: UnHealthyHostCount, statistic Maximum, period 1 minute, Greater/Equal than 1."
  />
</figure>

In words: if any server is unhealthy in any minute, tell me.

## Step 3: Say where to send it

An alarm doesn't send email itself. It sends a message to an **SNS topic**. **Amazon SNS** (Simple Notification Service) passes a message on to everyone who has signed up to the topic: emails, text messages or other programs.

1. Leave **In alarm** selected.
2. Choose **Create new topic**.
3. **Create a new topic:** `{{ns}}-alarms`
4. **Email endpoints:** your own email address.
5. Choose **Create topic**, then **Next**.

<figure class="screenshot">
  <img
    src="/images/labs/09-01/topic.png"
    alt="Creating a new SNS topic called {{ns}}-alarms, with an email address to notify."
  />
</figure>

6. **Alarm name:** `{{ns}}-unhealthy-servers`
7. Choose **Next**, then **Create alarm**.

Now check your email. There's a message from **AWS Notifications**. Open it and choose **Confirm subscription**. Until you do, nothing is sent: AWS won't email an address until its owner agrees.

The alarm starts as **Insufficient data**, because it hasn't seen any numbers yet. Within a minute or two it says **OK**.

## Step 4: Break it

Someone is tidying up security groups and deletes a rule they don't recognise.

1. In **Security Groups**, select `{{ns}}-app-sg`.
2. Choose **Edit inbound rules**, delete the rule for port 80 from `{{ns}}-alb-sg`, and choose **Save rules**.

Open your site. It waits 10 seconds, then shows **504 Gateway Time-out**.

Now wait for the email. It takes three or four minutes.

<div class="callout break"><b>Think about it first.</b> The site broke immediately. Why does the alarm take minutes?</div>

Three delays add up. A server has to fail two health checks, 30 seconds apart. The load balancer reports its numbers once a minute. And CloudWatch waits for a minute to finish before it judges it. An alarm is never instant. For a site where every minute matters, you'd check more often, and pay more for it.

<figure class="screenshot">
  <img
    src="/images/labs/09-01/in-alarm.png"
    alt="The alarm's graph: UnHealthyHostCount rises from 0 above the red line at 1, and the state is In alarm."
  />
</figure>

The email has the alarm's name, the time, and the reason. It looks like this, shortened:

```text
Subject: ALARM: "{{ns}}-unhealthy-servers" in EU (Ireland)

State Change:      OK -> ALARM
Reason for State Change:
  Threshold Crossed: 1 out of the last 1 datapoints [2.0 (23/12/26 02:03:00)]
  was greater than or equal to the threshold (1.0)
```

## Step 5: What the graphs tell you

Go back to your load balancer's **Monitoring** tab.

<figure class="screenshot">
  <img
    src="/images/labs/09-01/elb-5xx.png"
    alt="The load balancer's graphs: ELB 5XXs and ELB 504s have risen from nothing, while Target 5XXs has no data."
  />
</figure>

- **ELB 5XXs** and **ELB 504s** have gone up. The load balancer passed requests on, and nobody answered.
- **Target 5XXs** still has no data. The app never sent an error, because the requests never got to it.

So the app isn't the problem. Something between the load balancer and the servers is. You know it's a security group, because you broke it. In Lab 9.4 you won't.

Now look at `{{ns}}-app-asg`, in the **Activity** tab:

<figure class="screenshot">
  <img
    src="/images/labs/09-01/activity.png"
    alt="The Auto Scaling group's activity: instances terminated for failing the load balancer's health check, and new ones launched."
  />
</figure>

The group is doing what you asked in Lab 7.2: replacing servers the load balancer says are unhealthy. But every new server gets the same `{{ns}}-app-sg`, so it fails too, and gets replaced again.

**Replacing a server only helps when the server is the problem.** When every replacement fails the same way, look at what they share: the security group, the subnet, the launch template.

## Step 6: Fix it

1. Edit the inbound rules of `{{ns}}-app-sg` again.
2. Add a rule: **Type** **HTTP**, **Source** **Custom**, then `{{ns}}-alb-sg`. Choose **Save rules**.

The site comes back within seconds. The alarm takes a few minutes to return to **OK**, for the same reasons it took a few minutes to go off.

You don't get an email saying it's fixed, because you only asked about **In alarm**. On a real alarm, you'd add a second notification for **OK**.

## Choosing what to alarm on

Alarms are easy to add, and that's a trap. If you get twenty a day, you stop reading them, and miss the one that matters. A good alarm:

- **Means something is wrong for visitors,** or soon will be. "A server is at 80% CPU" may be perfectly fine.
- **Needs someone to do something.** If you wouldn't do anything about it, delete it.

## Keep or delete

Keep everything for Lab 9.2, and leave the loop running in CloudShell. If you're stopping for the day, set `{{ns}}-app-asg` to 0 and delete `{{ns}}-alb`. A new load balancer has a new code in its name, so you'd also have to edit the alarm to watch the new one.

## Summary

- CloudWatch already measures your AWS resources. The load balancer's **Monitoring** tab is the first place to look.
- **ELB 5XX** means the load balancer couldn't get an answer. **Target 5XX** means your app answered with an error.
- An alarm draws a line on a metric and sends a message to an SNS topic when it's crossed.
- Alarms are a few minutes behind real life.
- Auto Scaling can't fix a problem that every server shares.
