---
phase: 11
order: 1
title: The brief
type: challenge
time: 2 to 4 hours
cost: ~$0.06/hour
costNote: "While the load balancer and two servers are running. Do it in as many sittings as you like."
buildsOn: Lab 10.4
summary: No steps this time. Someone tells you what they need, you decide how to build it, and a script checks the result.
docs:
  - title: "AWS Well-Architected Framework"
    url: https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html
  - title: "Example: VPC with servers in private subnets"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/vpc-example-private-subnets-nat.html
draft: false
questions:
  - q: "Your site has two servers behind a load balancer. What has to be true for it to survive losing a zone?"
    options:
      - "The servers must be a larger instance type"
      - "Servers and load balancer both span two zones"
      - "There must be a NAT gateway in each zone"
      - "The site must use HTTPS"
    correct: 1
    hint: "Two servers in one zone fail together."
    explain: "Both layers have to be spread out. Two servers in one zone go down with the zone, however many of them there are."

  - q: "You built everything, and the site gives a <b>504</b> after ten seconds. Where do you look first?"
    options:
      - "The load balancer's security group"
      - "DNS"
      - "The rules between it and the servers"
      - "The Auto Scaling group's maximum"
    correct: 2
    hint: "A status code came back, so you reached the load balancer."
    explain: "504 means the load balancer sent the request on and got no answer. Something is dropping it silently, and that's what firewalls do."

  - q: "The client says the site should also let staff connect to the servers. Which is the best answer?"
    options:
      - "Open port 22 to 0.0.0.0/0"
      - "Give each server a public IP address"
      - "Use Session Manager, with no open port"
      - "Email everyone the private key"
    correct: 2
    hint: "Lab 5.3."
    explain: "Session Manager needs no open port, no public address and no key. It works by the server connecting out, so remember that it needs a way out: a NAT gateway or VPC endpoints."
---

**What you'll do:** Build the whole thing, from nothing, without instructions.

This is the point of everything before it. At work, nobody hands you numbered steps. They tell you what they need, and it's your job to work out the rest.

---

## The brief

The client is made up. What they're asking for isn't.

> We run a small business in Dublin, and our website was down for a day last month. The one server it was on stopped, and nobody noticed until customers rang us.
>
> We'd like a site that keeps working if something breaks. We don't want to be the ones who have to fix it at night. If there's a problem, we'd like to hear about it from you, not from customers.
>
> Someone also told us our old server could be reached directly from the internet. That worried us. And please don't spend more than you need to.

They haven't mentioned a VPC, a load balancer or a security group. People don't. Turning what they said into what to build is the job.

## What they need

Here's the brief as a list. Each line is something you can check.

1. **People reach the site at one address.** It answers with your hello app.
2. **It survives losing an Availability Zone.**
3. **If a server dies, a new one replaces it** without anyone doing anything. That includes a server that's running but whose app has stopped.
4. **Nobody can reach a server directly from the internet.** Only the load balancer can.
5. **Someone gets an email** when a server is unhealthy.
6. **It doesn't waste money.** Nothing runs that isn't needed.

## The rules

- Start from an **empty VPC**. Don't use the default VPC, or anything left from earlier phases, except your AMI `{{ns}}-web-ami`.
- Build it **by hand or with CloudFormation**. If you use the templates from Phase 10, you'll have most of it in ten minutes. That's allowed, but do it by hand first if you can. You'll learn more from the hour it takes.
- Call things what you like. `{{ns}}-final-…` is a good choice, because it makes them easy to find and delete.
- Looking things up is fine. Everyone does it, every day. Use the earlier labs, the [reference](/reference) and AWS's documentation.

## Before you open the console

Take ten minutes with a pen and paper. Draw the network, and write down:

- the VPC's range, and a range for each subnet
- which subnets are public, and what makes them public
- each security group, and exactly what it lets in, from where
- the order you'll build things in

If you can draw it, you can build it. If you get stuck on the drawing, that's the part to go back and read again.

<details class="hint"><summary>Hint: how many subnets?</summary>

Four. The load balancer needs a public subnet in each of two zones, and the servers need a private subnet in each of the same two zones.

</details>

<details class="hint"><summary>Hint: what order?</summary>

Work from the bottom up, so that each thing exists before something needs it:

1. VPC, subnets, internet gateway, public route table
2. Security groups
3. Target group, load balancer, listener
4. Launch template, Auto Scaling group
5. SNS topic, subscription, alarm

</details>

<details class="hint"><summary>Hint: do the servers need a way out to the internet?</summary>

What would they download? If the app is already in your AMI, nothing. A NAT gateway would be the most expensive thing in your design, doing no work.

If you'd rather install the app with user data, you do need one, at least while servers are starting. It's a real choice with a real cost. Be ready to explain yours.

</details>

<details class="hint"><summary>Hint: the site doesn't work</summary>

Use the table from [Lab 9.4](/labs/09-04-something-is-broken). What you see tells you how far the request got:

- **Nothing, then a timeout:** it never reached the load balancer.
- **503:** the load balancer has no servers.
- **502:** the server answered with a refusal. Is the app running?
- **504 after ten seconds:** the server never answered. Look at the rules between them.

</details>

## Check it

When you think it's finished, open **CloudShell** and download the checker:

```bash
curl -fsSL https://inthelab.ie/files/check-my-work.sh -o check-my-work.sh
```

It only reads. It doesn't create, change or delete anything, and it doesn't send anything to us. [Read it first](/files/check-my-work.sh), as you should with any script.

Run it with your load balancer's address:

```bash
bash check-my-work.sh http://YOUR-ADDRESS
```

It works out everything else from the address, so your names don't matter. Here's a site that's nearly there:

<figure class="screenshot">
  <img
    src="/images/labs/11-01/checker.png"
    alt="The checker's output: 14 lines say PASS. One says TODO: no alarm on this load balancer sends a message, Lab 9.1."
  />
</figure>

Each line starts with one of these:

- **PASS:** that part meets the brief.
- **TODO:** that part doesn't yet. The line below says which lab to look at.

If none of your servers are healthy yet, it stops early and says so. Keep going until there's nothing left to do.

## Now try to break it

The script checks how things are set up. It can't tell you whether they work when something goes wrong. Only breaking it does that.

Keep this running in one CloudShell tab:

```bash
while true; do date +%T; curl -s -m 5 -o /dev/null -w "%{http_code}\n" http://YOUR-ADDRESS; sleep 5; done
```

Then, one at a time:

1. **Terminate a server** in the console. Does the site stay up? How long until there are two again?
2. **Remove the rule** that lets the load balancer reach the servers. Do you get an email? How long did it take? Put the rule back.
3. **Ask yourself what would happen** if a whole zone went. Which parts are left?

If the email doesn't come, your client finds out from their customers again. Fix that before anything else.

Press <kbd>Ctrl</kbd>+<kbd>C</kbd> to stop the loop.

## If you want more

None of this is in the brief. Each one is something a real client would ask for next.

- **HTTPS**, with a certificate, and HTTP sent to it. Labs 8.1 and 8.2, with or without a domain.
- **More servers when it's busy.** Lab 7.4.
- **Logs that outlive the servers.** Lab 9.2. How will the agent reach CloudWatch from a private subnet?
- **All of it in one template,** including the alarm. Lab 10.2 has most of it.

## Keep or delete

Leave it running until you've read the next lab, which uses it. It costs about 6 cents an hour, so if you're stopping for the day, delete the load balancer, the Auto Scaling group and any NAT gateway first.
