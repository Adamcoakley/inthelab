---
phase: 6
order: 3
title: One address for both
type: lab
time: ~40 min
cost: ~$0.06/hour
costNote: "For the load balancer and both servers."
buildsOn: Lab 6.2
summary: Put an Application Load Balancer in front of both servers, watch its health checks fail, fix the security group, and see visitors shared between zones.
docs:
  - title: "What is an Application Load Balancer?"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/introduction.html
  - title: "Target groups for your Application Load Balancers"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-target-groups.html
  - title: "Health checks for Application Load Balancer target groups"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/target-group-health-checks.html
  - title: "Elastic Load Balancing pricing"
    url: https://aws.amazon.com/elasticloadbalancing/pricing/
draft: false
questions:
  - q: "Why does the load balancer go in the <b>public</b> subnets, while the servers stay private?"
    options:
      - "Load balancers can't be in private subnets"
      - "Visitors reach it from the internet"
      - "It's cheaper"
      - "So you can SSH to it"
    correct: 1
    hint: "Who talks to the load balancer, and who does it talk to?"
    explain: "The load balancer is the only thing visitors ever connect to, so it lives where the internet can reach it. It reaches the servers over their private addresses, which never need to be public."

  - q: "Both targets show <b>Unhealthy</b> with <b>Request timed out</b>. The app is running on both. What's wrong?"
    options:
      - "The health check path should be /health"
      - "{{ns}}-app-sg doesn't allow the load balancer in"
      - "The servers need public IPs"
      - "The load balancer is in the wrong Region"
    correct: 1
    hint: "What did you do to {{ns}}-app-sg at the end of Lab 5.3?"
    explain: "You removed every inbound rule from {{ns}}-app-sg. The health checks are new connections to port 80, so the security group drops them and they time out. Allowing port 80 from {{ns}}-alb-sg fixes it."

  - q: "Why allow port 80 from <code>{{ns}}-alb-sg</code> instead of from <code>0.0.0.0/0</code>?"
    options:
      - "It's the same thing"
      - "Nobody can go around the load balancer"
      - "0.0.0.0/0 doesn't work for private subnets"
      - "It's required for health checks to pass"
    correct: 1
    hint: "Lab 4.4 did the same with the bastion."
    explain: "Referencing {{ns}}-alb-sg means only things in that security group (the load balancer) can connect. Everything has to come through the front door, where you can add HTTPS and a firewall in Phase 8."
---

**What you'll do:** Create an **Application Load Balancer**, give it both servers, find out why it says they're broken, and fix it.

---

## What a load balancer does

A **load balancer** is a single address that visitors connect to. It passes each request on to one of the servers behind it, and keeps checking which servers are working.

AWS has a few kinds. The **Application Load Balancer** (ALB) understands HTTP: it can read the address and headers of each request, which you'll use in Phase 8 for HTTPS. It's the usual choice for websites and APIs.

It's made of three parts:

- **Target group:** the list of servers (called **targets**) to send requests to, and how to check they're working.
- **Listener:** what the load balancer listens for, such as HTTP on port 80, and what to do with it, such as "send it to this target group".
- **The load balancer itself:** with a node in each zone you choose, and one public DNS name.

<div class="diagram">
  <img
    src="/images/labs/06-03/alb-arch.svg"
    alt="Visitors connect to the load balancer, which has a node in public-a and public-b. It sends requests to app-1 in private-a and app-2 in private-b. alb-sg allows port 80 from anywhere; app-sg allows port 80 only from alb-sg."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">one public address in front; the servers stay private</div>
</div>

The load balancer sits in your **public** subnets, because visitors reach it from the internet. The servers stay in the **private** subnets. Visitors never connect to them directly: only the load balancer does.

**Health checks** are how the load balancer knows which servers are working. Every 30 seconds it sends a request to each one. If a server answers properly, it's **healthy** and gets visitors. If it stops answering, it's **unhealthy**, and the load balancer stops sending it anyone.

<div class="callout break"><b>This one costs money.</b> An Application Load Balancer is charged for every hour it exists, plus a small charge based on traffic, plus its public IP addresses. With your two servers, that's about $0.06 an hour. You'll delete it at the end of this phase.</div>

## Step 1: A security group for the load balancer

The load balancer needs its own security group: anyone may connect on port 80.

1. In the EC2 console, choose **Security Groups**, then **Create security group**.
2. **Security group name:** `{{ns}}-alb-sg`
3. **Description:** `Load balancer security group`
4. **VPC:** `{{ns}}-vpc`
5. Under **Inbound rules**, choose **Add rule**. **Type:** **HTTP**, **Source type:** **Anywhere-IPv4**.

<figure class="screenshot">
  <img
    src="/images/labs/06-03/alb-sg.png"
    alt="Creating {{ns}}-alb-sg in your VPC with an inbound rule allowing HTTP on port 80 from 0.0.0.0/0."
  />
</figure>

6. Leave the outbound rule as it is, and choose **Create security group**.

AWS shows a yellow warning about `0.0.0.0/0`. For a public website that's what you want: anyone may visit. It's the servers you're keeping private.

## Step 2: A target group

1. Choose **Target Groups**, then **Create target group**.
2. **Target type:** **Instances**. You'll register EC2 servers by name.
3. **Target group name:** `{{ns}}-app-tg`
4. **Protocol : Port:** **HTTP** : `80`. The app listens on port 80.
5. **VPC:** `{{ns}}-vpc`

<figure class="screenshot">
  <img
    src="/images/labs/06-03/target-group.png"
    alt="The target group settings: Instances, the name {{ns}}-app-tg, HTTP on port 80, and your VPC."
  />
</figure>

6. Under **Health checks**, leave **HTTP** and the path `/`. The load balancer will ask each server for its home page, the same page a visitor sees.
7. Open **Advanced health check settings** and look, without changing anything:

<figure class="screenshot">
  <img
    src="/images/labs/06-03/health-check.png"
    alt="The health check settings: path /, healthy threshold 5, unhealthy threshold 2, timeout 5 seconds, interval 30 seconds."
  />
</figure>

- **Healthy threshold 5:** an unhealthy server needs 5 good answers in a row to count as healthy again. (A brand new one only needs 1.)
- **Unhealthy threshold 2:** 2 failures in a row and it's taken out.
- **Timeout 5 seconds:** no answer in 5 seconds counts as a failure.
- **Interval 30 seconds:** one check every 30 seconds.

So it's quick to take a server out (about a minute) and slower to trust it again (about two and a half minutes). That's deliberate: a server that's failing on and off shouldn't keep getting visitors.

8. Choose **Next**.
9. Under **Available instances**, tick `{{ns}}-app-1` and `{{ns}}-app-2`. Check the port is `80`, then choose **Include as pending below**.

<figure class="screenshot">
  <img
    src="/images/labs/06-03/register-targets.png"
    alt="Register targets: {{ns}}-app-1 and {{ns}}-app-2 listed under Review targets, both on port 80."
  />
</figure>

10. Choose **Next**, check the summary, and choose **Create target group**.

## Step 3: The load balancer

1. Choose **Load Balancers**, then **Create load balancer**.
2. Under **Application Load Balancer**, choose **Create**.
3. **Load balancer name:** `{{ns}}-alb`
4. **Scheme:** **Internet-facing**. It accepts connections from the internet. An **Internal** one would only accept them from inside your VPC.
5. **Load balancer IP address type:** **IPv4**

Under **Network mapping**:

6. **VPC:** `{{ns}}-vpc`
7. **Availability Zones and subnets:** tick **eu-west-1a** and choose `{{ns}}-public-a`, then tick **eu-west-1b** and choose `{{ns}}-public-b`.

<figure class="screenshot">
  <img
    src="/images/labs/06-03/alb-mapping.png"
    alt="Network mapping: eu-west-1a with {{ns}}-public-a and eu-west-1b with {{ns}}-public-b."
  />
</figure>

An ALB needs at least two zones. That's not a coincidence: it's built to keep working if one goes down.

8. **Security groups:** remove **default**, and choose `{{ns}}-alb-sg`.
9. **Listeners and routing:** the listener is **HTTP** on port **80**. For **Routing action**, choose **Forward to target groups**, then `{{ns}}-app-tg`.

<figure class="screenshot">
  <img
    src="/images/labs/06-03/alb-listener.png"
    alt="Security group {{ns}}-alb-sg, and an HTTP listener on port 80 forwarding to {{ns}}-app-tg."
  />
</figure>

10. Leave everything else, including the optional extras under **Service integrations**, and choose **Create load balancer**.

The **State** starts as **Provisioning**. After a few minutes it changes to **Active**. Copy the **DNS name**: something like `{{ns}}-alb-1234567890.eu-west-1.elb.amazonaws.com`.

## Step 4: Something's wrong

Open the DNS name in your browser, starting with `http://`:

```text
http://{{ns}}-alb-1234567890.eu-west-1.elb.amazonaws.com
```

It doesn't show your app. The page loads for about 10 seconds, then shows **504 Gateway Time-out**. A **504** comes from the load balancer: it passed your request on, and no server answered in time.

<div class="callout break"><b>Think about it first.</b> Both servers are running, with the app installed. What's stopping the load balancer from reaching them?</div>

Choose **Target Groups**, select `{{ns}}-app-tg`, and open the **Targets** tab.

<figure class="screenshot">
  <img
    src="/images/labs/06-03/targets-unhealthy.png"
    alt="Both targets Unhealthy, with Request timed out as the reason."
  />
</figure>

Both are **Unhealthy**, and the reason is **Request timed out**. The health checks aren't getting an answer at all.

You've seen "timed out" before. In Lab 3.3 it was a security group with no rule for SSH. Here it's the same thing: at the end of Lab 5.3 you removed every inbound rule from `{{ns}}-app-sg`. The health checks are new connections to port 80, and `{{ns}}-app-sg` drops them.

## Step 5: Let the load balancer in

You could allow port 80 from anywhere, but then anyone inside your VPC could go round the load balancer. Instead, allow it only from the load balancer's security group, the same trick you used for the bastion in Lab 4.4.

1. Choose **Security Groups** and select `{{ns}}-app-sg`.
2. On the **Inbound rules** tab, choose **Edit inbound rules**, then **Add rule**.
3. **Type:** **HTTP**
4. **Source:** **Custom**, then choose `{{ns}}-alb-sg` from the list (it starts with `sg-`).
5. Choose **Save rules**.

<figure class="screenshot">
  <img
    src="/images/labs/06-03/app-sg-from-alb.png"
    alt="{{ns}}-app-sg's inbound rules: HTTP on port 80 from the {{ns}}-alb-sg security group."
  />
</figure>

Go back to the target group's **Targets** tab. It still says **Unhealthy**, but try the site now and it may already load. When every target is unhealthy, the load balancer has nothing better to choose from, so it sends requests to all of them anyway. This is called **failing open**.

The checks now get through, but remember the healthy threshold: 5 good answers, 30 seconds apart. After about two and a half minutes, choose the refresh button. Both targets show **Healthy**.

<figure class="screenshot">
  <img
    src="/images/labs/06-03/targets-healthy.png"
    alt="Both targets Healthy: {{ns}}-app-1 in eu-west-1a and {{ns}}-app-2 in eu-west-1b."
  />
</figure>

## Step 6: One address, two servers

Open the load balancer's DNS name in your browser again. This time you see your app.

<figure class="screenshot">
  <img
    src="/images/labs/06-03/hello-via-alb.png"
    alt="The hello page reached through the load balancer's DNS name, showing which server and Availability Zone answered."
  />
</figure>

The page tells you which server answered and which zone it's in. Refresh a few times. Sometimes it's `{{ns}}-app-1` in `eu-west-1a`, sometimes `{{ns}}-app-2` in `eu-west-1b`. The pattern can look uneven, because your browser also makes requests you don't see, such as one for the little icon in the tab, and each of those goes to the next server too.

A terminal shows it more clearly. The app replies with one short line when you use `curl`. Open **CloudShell** (the terminal icon at the top of the console, from Lab 1.4), so the command is the same whatever computer you're on, and run this with your DNS name:

```bash
for i in 1 2 3 4 5 6; do curl -s http://{{ns}}-alb-1234567890.eu-west-1.elb.amazonaws.com; done
```

- `for i in 1 2 3 4 5 6; do ...; done` runs the command six times.
- `curl -s` makes a fresh request each time, without the progress meter.

You'll see the two servers take turns, something like:

```text
Hello from ip-10-0-2-215 (eu-west-1a)
Hello from ip-10-0-4-87 (eu-west-1b)
Hello from ip-10-0-2-215 (eu-west-1a)
Hello from ip-10-0-4-87 (eu-west-1b)
```

Your IPs will be different, and the order won't always be neat. That's one address, with two servers in two zones behind it, and neither of them reachable from the internet.

## Keep or delete

Keep everything for the next lab, where you'll take a zone away.

If you're stopping for the day, delete the load balancer: it's charged by the hour. Choose **Load Balancers**, select `{{ns}}-alb`, then **Actions**, **Delete load balancer**, and confirm. Keep the target group (it's free), and stop the two servers. Next time, start the servers and repeat Step 3; the target group and security groups are still set up.

## Summary

- A load balancer is one public address in front of several servers.
- An ALB is made of a target group, a listener and the load balancer itself, with a node in at least two zones.
- Health checks decide which servers get visitors: 2 failures take a server out, 5 successes bring it back.
- "Request timed out" on a health check usually means a security group is blocking it.
- Allow traffic from the load balancer's security group, not from everywhere, so nobody can go round it.
