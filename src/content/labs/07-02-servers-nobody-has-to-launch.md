---
phase: 7
order: 2
title: Servers nobody has to launch
type: lab
time: ~40 min
cost: ~$0.06/hour
costNote: "For the load balancer and two servers."
buildsOn: Lab 7.1
summary: Create an Auto Scaling group that keeps two app servers running across both zones, registers them with the load balancer, and replaces the servers you built by hand.
docs:
  - title: "What is Amazon EC2 Auto Scaling?"
    url: https://docs.aws.amazon.com/autoscaling/ec2/userguide/what-is-amazon-ec2-auto-scaling.html
  - title: "Create an Auto Scaling group using a launch template"
    url: https://docs.aws.amazon.com/autoscaling/ec2/userguide/create-asg-launch-template.html
  - title: "Attach an ELB load balancer to your Auto Scaling group"
    url: https://docs.aws.amazon.com/autoscaling/ec2/userguide/attach-load-balancer-asg.html
  - title: "About the health checks for your Auto Scaling group"
    url: https://docs.aws.amazon.com/autoscaling/ec2/userguide/health-checks-overview.html
draft: false
questions:
  - q: "Your group has minimum 2, desired 2, maximum 4. How many servers does it try to keep running right now?"
    options:
      - "4"
      - "2: the desired capacity"
      - "3, halfway between"
      - "0 until there's traffic"
    correct: 1
    hint: "Which number is what it aims for, and which are limits?"
    explain: "Desired capacity is what the group aims for. Minimum and maximum are the limits that scaling (Lab 7.4) can move it between."

  - q: "You didn't tick <b>Turn on Elastic Load Balancing health checks</b>. The app on one server crashes, but the server keeps running. What happens?"
    options:
      - "The group replaces it straight away"
      - "It gets no visitors, but it isn't replaced"
      - "The whole group stops"
      - "The load balancer restarts the app"
    correct: 1
    hint: "By default, what does the group check?"
    explain: "By default, an Auto Scaling group only checks that the server is running. With ELB health checks on, it also listens to the load balancer, so a server whose app has stopped answering gets replaced too."

  - q: "You choose both private subnets for the group and set desired capacity to 2. Where do the servers go?"
    options:
      - "Both in {{ns}}-private-a"
      - "One in each zone"
      - "Wherever is cheapest"
      - "In the public subnets"
    correct: 1
    hint: "What does an Auto Scaling group try to do with the zones you give it?"
    explain: "An Auto Scaling group spreads servers as evenly as it can across the zones you choose. With two servers and two zones, that's one each."
---

**What you'll do:** Create an **Auto Scaling group** that keeps two app servers running across both zones and adds them to your load balancer. Then retire the servers you built by hand.

---

## What an Auto Scaling group does

An **Auto Scaling group** is a group of servers that AWS looks after for you. You tell it:

- **What to launch:** your launch template.
- **Where:** which subnets, so which zones.
- **How many:** a **desired capacity** (how many it aims for), plus a **minimum** and **maximum** it must stay between.

Then it does the work. If there are fewer servers than it wants, it launches more from the template. If one breaks, it replaces it. Each new server is added to your load balancer's target group, and each one it removes is taken out first.

<div class="diagram">
  <img
    src="/images/labs/07-02/asg.svg"
    alt="An Auto Scaling group spanning private-a and private-b, keeping one server in each, launched from the launch template and registered with the load balancer's target group. Desired 2, minimum 2, maximum 4."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">you set the numbers; the group launches, registers and replaces servers</div>
</div>

Auto Scaling groups are free. You pay for the servers they launch.

## Before you start: the load balancer

If you deleted `{{ns}}-alb` at the end of Phase 6, create it again now: follow Step 3 of Lab 6.3. Your target group and security groups are still set up, so it only takes a few minutes.

`{{ns}}-app-1` and `{{ns}}-app-2` can stay stopped. The group will replace them.

<div class="callout break"><b>This costs money.</b> The load balancer and two t3.micro servers come to about $0.06 an hour. You'll delete the group and the load balancer at the end of this phase.</div>

## Step 1: Choose the template

1. In the EC2 console, under **Auto Scaling**, choose **Auto Scaling Groups**, then **Create Auto Scaling group**.
2. **Auto Scaling group name:** `{{ns}}-app-asg`
3. **Launch template:** `{{ns}}-app-lt`. Check the summary underneath shows your AMI, `t3.micro` and `{{ns}}-app-sg`.
4. Choose **Next**.

## Step 2: Choose the zones

1. **VPC:** `{{ns}}-vpc`
2. **Availability Zones and subnets:** choose `{{ns}}-private-a` and `{{ns}}-private-b`.

<figure class="screenshot">
  <img
    src="/images/labs/07-02/asg-subnets.png"
    alt="The VPC and the two private subnets, {{ns}}-private-a in eu-west-1a and {{ns}}-private-b in eu-west-1b."
  />
</figure>

Only the private subnets: the servers stay private, and the load balancer is the only way in.

3. Leave **Availability Zone distribution** as it is, and choose **Next**.

## Step 3: Connect it to the load balancer

1. **Load balancing:** **Attach to an existing load balancer**.
2. Choose **Choose from your load balancer target groups**, then `{{ns}}-app-tg | HTTP`.

<figure class="screenshot">
  <img
    src="/images/labs/07-02/asg-load-balancer.png"
    alt="Load balancing: attach to an existing load balancer, with the target group {{ns}}-app-tg chosen."
  />
</figure>

You attach the **target group**, not the load balancer itself: the group adds and removes servers in the target group, and the load balancer sends visitors to whatever's in it.

3. Under **Health checks**, tick **Turn on Elastic Load Balancing health checks**.

<figure class="screenshot">
  <img
    src="/images/labs/07-02/asg-health-checks.png"
    alt="Health checks, with Turn on Elastic Load Balancing health checks ticked."
  />
</figure>

By default, the group only checks that each server is **running**. With this on, it also listens to the load balancer's health checks from Lab 6.3, so a server that's running but whose app has stopped answering gets replaced too.

4. Leave **Health check grace period** at `300` seconds. A new server isn't judged on the load balancer's checks for its first five minutes, giving it time to boot and start the app.
5. Choose **Next**.

## Step 4: How many

1. **Desired capacity:** `2`
2. **Min desired capacity:** `2`
3. **Max desired capacity:** `4`

<figure class="screenshot">
  <img
    src="/images/labs/07-02/asg-size.png"
    alt="Group size: desired capacity 2, minimum 2, maximum 4. Automatic scaling: no scaling policies."
  />
</figure>

The minimum of 2 means you always have a server in each zone. The maximum of 4 is a ceiling, so a mistake can't launch dozens of servers.

4. **Automatic scaling:** leave **No scaling policies**. You'll add one in Lab 7.4.
5. Choose **Skip to review**, check the settings, and choose **Create Auto Scaling group**.

## Step 5: Watch it work

Select `{{ns}}-app-asg` and open the **Activity** tab. Within about three minutes there are two entries, each starting **Launching a new EC2 instance**.

<figure class="screenshot">
  <img
    src="/images/labs/07-02/asg-activity.png"
    alt="The Activity tab: two successful entries, each launching a new EC2 instance."
  />
</figure>

Open the **Instance management** tab. There are two servers, one in `eu-west-1a` and one in `eu-west-1b`. The group spreads servers as evenly as it can across the zones you gave it.

They don't have names like `{{ns}}-app-1`: in **Instances**, their **Name** column is empty. The group replaces them freely, so you stop thinking about individual servers and think about the group. (If you want names in the list, you can add a `Name` tag to the group, and it copies the tag to every server it launches.)

Now open **Target Groups**, `{{ns}}-app-tg`, **Targets**. The two new servers are there: the group registered them. Within a minute or two they're **Healthy**.

## Step 6: Retire the hand-built servers

`{{ns}}-app-1` and `{{ns}}-app-2` are still in the target group (stopped). Take them out, then delete them:

1. In the target group's **Targets** tab, tick `{{ns}}-app-1` and `{{ns}}-app-2`, then choose **Deregister**.
2. In **Instances**, select both, then choose **Instance state**, **Terminate (delete) instance**, and confirm.

Open the load balancer's DNS name, or run the loop from Lab 6.3 in CloudShell. You see two servers you've never touched, one in each zone, serving your app.

## Keep or delete

Keep the group and the load balancer for the next lab.

If you're stopping for the day, set the group to zero rather than deleting it: select `{{ns}}-app-asg`, choose **Edit** under **Group details**, set desired, minimum and maximum to `0`, and choose **Update**. The group terminates its servers. Then delete the load balancer (Lab 6.4). Next time, recreate the load balancer and set the numbers back to 2, 2 and 4.

## Summary

- An Auto Scaling group launches servers from a launch template, in the subnets you choose, and keeps the number you ask for.
- Desired capacity is what it aims for; minimum and maximum are the limits.
- Attaching the target group makes it register and deregister servers with the load balancer.
- Turn on ELB health checks so a server with a broken app gets replaced, not just a stopped one.
- Servers in a group are copies. If one breaks, you replace it. You don't repair it.
