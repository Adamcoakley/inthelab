---
phase: 8
order: 1
title: A name people can remember
type: lab
time: ~35 min
cost: ~$0.06/hour
costNote: "For the load balancer and servers. The hosted zone is free if you delete it within 12 hours, otherwise $0.50 a month. No domain to buy."
buildsOn: Lab 7.7
summary: Give your load balancer a name with Route 53, using a made-up domain that costs nothing, and find out why the rest of the internet can't see it.
docs:
  - title: "What is Amazon Route 53?"
    url: https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/Welcome.html
  - title: "Choosing between alias and non-alias records"
    url: https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/resource-record-sets-choosing-alias-non-alias.html
  - title: "Routing traffic for subdomains"
    url: https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/dns-routing-traffic-for-subdomains.html
  - title: "Registering a new domain"
    url: https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/domain-register.html
  - title: "Amazon Route 53 pricing"
    url: https://aws.amazon.com/route53/pricing/
draft: false
questions:
  - q: "Why point your name at the load balancer with an <b>alias</b> record, not an A record with its IP addresses?"
    options:
      - "A records don't work in Route 53"
      - "The load balancer's addresses can change"
      - "Alias records are faster to type"
      - "IP addresses are private"
    correct: 1
    hint: "Does your load balancer have a fixed IP?"
    explain: "AWS changes a load balancer's IP addresses as it scales and replaces its nodes. An alias record points at the load balancer itself, so Route 53 always answers with its current addresses."

  - q: "Route 53's name server answers for your name, but a normal lookup says it doesn't exist. Why?"
    options:
      - "The load balancer is unhealthy"
      - "Nothing points to your hosted zone"
      - "The alias record is broken"
      - "Port 80 is closed"
    correct: 1
    hint: "How does a normal lookup find out which name servers to ask?"
    explain: "A hosted zone only answers questions it's asked. A normal lookup starts at the top of DNS and follows NS records down. If the level above your name has no NS records for it, the trail stops there. Owning the domain is what lets you add them."

  - q: "You delete the hosted zone two hours after creating it. Do you pay the $0.50?"
    options:
      - "Yes, the full month"
      - "No, it's free if deleted within 12 hours"
      - "Only half"
      - "Hosted zones are always free"
    correct: 1
    hint: "Route 53 pricing has a rule for testing."
    explain: "Hosted zones are charged by the month, not by the hour, but one deleted within 12 hours of being created isn't charged, to allow for testing. Queries are still charged, though alias queries to a load balancer are free."
---

**What you'll do:** Give your site a name like `app.{{ns}}-lab-48213907.test` instead of `{{ns}}-alb-1234567890.eu-west-1.elb.amazonaws.com`, without buying a domain.

---

## Bring your site back

If you scaled your group to 0 and deleted the load balancer at the end of Lab 7.4:

1. Create the load balancer again: follow Step 3 of Lab 6.3.
2. Open **Auto Scaling Groups**, select `{{ns}}-app-asg`, choose **Edit** under **Group details**, set desired `2`, minimum `2` and maximum `4`, and choose **Update**.

After a few minutes, the target group shows two **Healthy** servers, and the load balancer's DNS name shows your app.

## Names, and who answers for them

In Lab 0.2 you learnt that **DNS** turns names into addresses. Every name belongs to a **domain**, like `example.com`, and somebody runs the DNS for it: a set of **name servers** that answer questions like "what's the address of `app.example.com`?".

**Amazon Route 53** is AWS's DNS service. You keep the records for a domain in a **hosted zone**, and Route 53's name servers answer for it.

To use a name on the public internet, you have to own the domain, and that costs money: often $10 to $20 a year. You don't need one to learn how this works. Route 53 lets you create a hosted zone for any name, whether you own it or not, so you'll use one that ends in `.test`. That ending is reserved for testing: nobody can ever register it, so you can't clash with a real site.

<div class="callout why"><b>What a made-up name can and can't do.</b> Every Route 53 step is the same as with a real domain. The difference is that only you will know where to look for the name, so it won't open in a browser. You'll see exactly why in Step 4. If you do have a domain, there's an optional section at the end.</div>

A hosted zone costs $0.50 a month, but Route 53 doesn't charge for one you delete within 12 hours of creating it. Try to do Labs 8.1 to 8.3 in one day, and delete it at the end.

## Step 1: Create a hosted zone

1. Open **Route 53**, choose **Hosted zones**, then **Create hosted zone**.
2. **Domain name:** `{{ns}}-lab-` followed by **8 random digits**, then `.test`, like `{{ns}}-lab-48213907.test`. Make up your own digits. Route 53 limits how many zones can have the same name, and everyone doing this course starts with the same words.
3. **Type:** **Public hosted zone**. It answers questions from anyone on the internet. A **private** one only answers inside VPCs you choose.
4. Choose **Create hosted zone**.

<figure class="screenshot">
  <img
    src="/images/labs/08-01/hosted-zone.png"
    alt="A public hosted zone with two records: NS, listing four Route 53 name servers, and SOA."
  />
</figure>

The zone has two records already:

- **NS** (name server) lists four servers, with names like `ns-936.awsdns-53.net`. These are the Route 53 servers that answer for your zone. Yours will be different. Copy one of them: you'll need it in Step 3.
- **SOA** (start of authority) holds settings about the zone itself. Leave it alone.

## Step 2: Point a name at your load balancer

1. In your hosted zone, choose **Create record**.
2. **Record name:** `app`. The full name is `app.{{ns}}-lab-YOUR_DIGITS.test`, with your own digits.
3. **Record type:** **A**. An A record gives an IPv4 address for a name.
4. Turn on **Alias**.
5. **Route traffic to:** **Alias to Application and Classic Load Balancer**, then **Europe (Ireland)**, then your load balancer (it starts with `dualstack.{{ns}}-alb`).
6. Leave **Routing policy** as **Simple routing** and **Evaluate target health** on, and choose **Create records**.

<figure class="screenshot">
  <img
    src="/images/labs/08-01/alias-record.png"
    alt="Creating an A record named app with Alias turned on, pointing at the load balancer in Europe (Ireland)."
  />
</figure>

An **alias record** is a Route 53 feature that points a name at an AWS resource instead of a fixed IP address. That matters here: your load balancer's IP addresses aren't fixed, and AWS changes them as it scales or replaces its nodes. The alias always answers with the current ones. Route 53 doesn't charge for queries to an alias that points at a load balancer.

<div class="diagram">
  <img
    src="/images/labs/08-01/dns-path.svg"
    alt="Your browser asks for your app's name. Route 53 answers with the load balancer's current IP addresses, using the alias record. The browser connects to the load balancer, which sends the request to a server."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">the name finds the load balancer; the load balancer finds a server</div>
</div>

## Step 3: Ask Route 53

Use `nslookup` on your own computer, as you did in Lab 0.6. This time, give it a second name: the server to ask. Use the one you copied in Step 1, and put your own digits in the name.

```bash
nslookup app.{{ns}}-lab-YOUR_DIGITS.test ns-936.awsdns-53.net
```

The end of the answer looks something like this, with different addresses (Windows lays it out slightly differently):

```text
Name:   app.{{ns}}-lab-48213907.test
Address: 203.0.113.25
Name:   app.{{ns}}-lab-48213907.test
Address: 203.0.113.80
```

Those are your load balancer's current IP addresses, one for each zone. You never typed them: the alias looked them up. Copy one for Step 5.

If the request times out, your network may block DNS questions to other servers. Some offices and schools do. Try another network, or a phone hotspot.

## Step 4: Now ask the normal way

Leave off the server name, so your computer asks its usual DNS server:

```bash
nslookup app.{{ns}}-lab-YOUR_DIGITS.test
```

The answer is an error, such as `NXDOMAIN` or **Non-existent domain**: there's no such name.

<div class="callout break"><b>Think about it first.</b> Route 53 gave you the right answer a moment ago. Why does the normal lookup say the name doesn't exist?</div>

A normal lookup doesn't know about your hosted zone. It works from the top down:

1. It asks the **root** servers: who looks after `.com`? (Or `.ie`, or `.test`.)
2. It asks *those* servers: who looks after `example.com`?
3. It asks *those* servers: what's the address of `app.example.com`?

Each level points to the next with **NS** records. This is called **delegation**. For your made-up name, nobody above you has an NS record that points to Route 53, so the trail stops. Your zone is ready to answer, but nobody is sent to it.

That's what you pay for when you register a domain: the level above adds NS records that point to your name servers.

## Step 5: Visit the site by name

You know the address, so you can give it to `curl` yourself. In CloudShell, replace `YOUR_DIGITS` with yours, and `YOUR_IP` with one of the addresses from Step 3:

```bash
NAME=app.{{ns}}-lab-YOUR_DIGITS.test
IP=YOUR_IP
curl -s --resolve $NAME:80:$IP http://$NAME
```

- `NAME=...` and `IP=...` save the name and the address, so you don't have to type them each time.
- `--resolve name:port:address` tells curl "for this name and port, use this address", so it skips DNS.

```text
Hello from ip-10-0-2-215 (eu-west-1a)
```

That request used your name all the way to the load balancer. The only thing missing is the public lookup.

The address isn't encrypted, though: it starts with `http://`, so everything between you and the load balancer travels as plain text. That's the next lab.

## Optional: use a real domain

You don't need this for the rest of the course. There are two ways:

- **You already own a domain with another company.** You can hand one part of it to Route 53, such as `aws.yourdomain.com`, and leave everything else alone. Create a hosted zone for `aws.yourdomain.com`. Then, at the company that runs your DNS, add **NS** records named `aws` with the four name servers from the zone. That's the delegation from Step 4. It can take from a few minutes to a few hours to work.
- **You want a new one.** In Route 53, choose **Registered domains**, then **Register domains**. You pay for a year straight away and it isn't refundable. Registration needs a real contact email, and AWS asks you to confirm it. Route 53 creates the hosted zone for you.

Either way, Step 2 is the same, and then the name opens in any browser.

## Keep or delete

Keep the hosted zone and record: the next two labs use them.

If you're stopping for the day, delete the hosted zone so it doesn't cost $0.50: delete the `app` record first, then the zone. Then set the group to 0 and delete the load balancer, as at the end of Lab 7.4. Creating them again takes about ten minutes.

## Summary

- Route 53 is AWS's DNS service; a hosted zone holds the records for a domain.
- You can create a hosted zone for any name, but the internet only finds it if the level above points to it with NS records.
- Registering a domain is what gets you that delegation.
- An alias record points a name at an AWS resource, follows its IP addresses, and is free to query for load balancers.
- A hosted zone costs $0.50 a month, but not if you delete it within 12 hours.
