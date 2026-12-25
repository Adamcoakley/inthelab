---
phase: 5
order: 1
title: A way out that isn't a way in
type: lab
time: ~30 min
cost: ~$0.08/hour
costNote: "Charged for as long as the NAT gateway exists, busy or not."
buildsOn: Lab 4.5
summary: Add a NAT gateway so your private server can download updates, while nothing on the internet can reach it.
docs:
  - title: "NAT gateways"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/vpc-nat-gateway.html
  - title: "NAT gateway basics"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-basics.html
  - title: "Amazon VPC pricing"
    url: https://aws.amazon.com/vpc/pricing/
draft: false
questions:
  - q: "Why does the NAT gateway go in the <b>public</b> subnet, not the private one?"
    options:
      - "Private subnets can't hold AWS resources"
      - "It needs a route to the internet gateway"
      - "It's cheaper there"
      - "So you can SSH to it"
    correct: 1
    hint: "When the NAT gateway sends traffic on, which route table decides where it goes?"
    explain: "The NAT gateway passes your traffic on to the internet gateway. It can only do that from a subnet whose route table sends 0.0.0.0/0 to the internet gateway, and that's {{ns}}-public-a."

  - q: "You created the NAT gateway, but <code>dnf</code> still times out on <code>{{ns}}-app-1</code>. What's the most likely cause?"
    options:
      - "The NAT gateway needs a reboot"
      - "{{ns}}-app-sg blocks outbound traffic"
      - "{{ns}}-private-rt has no route to the NAT gateway"
      - "The Elastic IP is in the wrong subnet"
    correct: 2
    hint: "Creating something doesn't mean anything uses it yet."
    explain: "A NAT gateway does nothing until a route table sends traffic to it. Without 0.0.0.0/0 → nat in {{ns}}-private-rt, {{ns}}-app-1's traffic still has nowhere to go."

  - q: "Someone on the internet sends a request to your NAT gateway's public IP, hoping to reach <code>{{ns}}-app-1</code>. What happens?"
    options:
      - "It's passed to {{ns}}-app-1, because {{ns}}-app-1 uses that IP"
      - "It's dropped, because {{ns}}-app-1 didn't start it"
      - "It reaches {{ns}}-app-1, but {{ns}}-app-sg blocks it"
      - "It reaches the bastion instead"
    correct: 1
    hint: "The NAT gateway only lets in replies."
    explain: "The NAT gateway only passes traffic back in when it's a reply to a connection one of your servers started. A new connection from outside matches nothing, so it's dropped before it gets anywhere near {{ns}}-app-1."
---

**What you'll do:** Give your private server a way out to the internet, through a **NAT gateway**, and prove that it's still unreachable from outside.

---

## Where you left off

In Lab 4.5, `{{ns}}-app-1` couldn't download updates. Its route table had nowhere to send traffic that was leaving the VPC. And you couldn't just point it at the internet gateway, because the server has no public IP.

You need a way out that isn't a way in.

## Start your servers

If you stopped them at the end of Phase 4, start them again: in the EC2 console, select `{{ns}}-bastion` and `{{ns}}-app-1`, then choose **Instance state**, **Start instance**.

Your bastion has a new public IP now. Update the `HostName` line under `Host bastion` in your SSH config, the same way as at the end of Lab 4.5.

## What a NAT gateway does

**NAT** stands for **network address translation**: swapping one address for another as traffic passes through. A **NAT gateway** is an AWS service that does this for your private servers.

It sits in your public subnet with its own public IP. When `{{ns}}-app-1` sends a request out, the NAT gateway swaps `{{ns}}-app-1`'s private address for its own public one and sends it on. The website replies to the NAT gateway, which passes the reply back to `{{ns}}-app-1`.

<div class="diagram">
  <img
    src="/images/labs/05-01/nat-translation.svg"
    alt="Going out, the NAT gateway swaps app-1's private address for its own public one. The reply comes back to the NAT gateway, which passes it to app-1."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">the website only ever talks to the NAT gateway</div>
</div>

The important part is what it doesn't do. The NAT gateway only lets traffic back in when it's a **reply** to a connection one of your servers started. If someone on the internet tries to start a connection to that public IP, there's nothing for it to match, and it's dropped.

That's the way out that isn't a way in. Your home router does the same for your laptop: you can browse any website, but nobody on the internet can connect to your laptop.

<div class="diagram">
  <img
    src="/images/labs/05-01/arch-nat.svg"
    alt="app-1 sends traffic to the NAT gateway in public-a, which sends it out through the internet gateway. Nothing from the internet can start a connection to app-1."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">out through the NAT gateway, then the internet gateway; nothing starts a connection in</div>
</div>

Notice where it goes: in `{{ns}}-public-a`, not `{{ns}}-private-a`. The NAT gateway has to pass your traffic on to the internet gateway, and only `{{ns}}-public-a`'s route table has a route to it.

<div class="callout break"><b>This one costs money.</b> A NAT gateway is charged for every hour it exists, whether or not anything uses it, plus a charge for each GB of data it processes. In Ireland that's about $0.05 an hour. With its public IP, that's nearly $40 a month if you forget about it. You'll delete it at the end of this phase. On the Free plan it comes out of your credits.</div>

## Step 1: Create the NAT gateway

1. In the VPC console, choose **NAT gateways**, then **Create NAT gateway**.
2. **Name:** `{{ns}}-nat`
3. **Availability mode:** **Zonal**. This puts the NAT gateway in one subnet that you choose, which makes it easier to see how it works. The **Regional** option spreads across every Availability Zone for you; you'll come back to that in Phase 6.
4. **Subnet:** `{{ns}}-public-a`
5. **Connectivity type:** **Public**. That's the type that can reach the internet. A **Private** NAT gateway only connects to other private networks.
6. **Elastic IP allocation ID:** choose **Allocate Elastic IP**. An **Elastic IP** is a public IP that stays the same until you release it (you read about these in Lab 3.7). Your NAT gateway needs one so that the internet has an address to reply to.
7. Choose **Create NAT gateway**.

<figure class="screenshot">
  <img
    src="/images/labs/05-01/create-nat.png"
    alt="The Create NAT gateway form with Zonal selected, the subnet set to {{ns}}-public-a, and an Elastic IP allocated."
  />
</figure>

The **State** starts as **Pending**. After a minute or two it changes to **Available**. Note down the **Primary public IPv4 address**: that's the Elastic IP.

<figure class="screenshot">
  <img
    src="/images/labs/05-01/nat-available.png"
    alt="The NAT gateway's details: state Available, a primary public IPv4 address, and subnet {{ns}}-public-a."
  />
</figure>

The blue box at the top is AWS warning you about the cost, and pointing out that no route table sends traffic to it yet. That's the next step.

## Step 2: Prove it isn't enough

Connect to your app server, replacing `10.0.2.37` with its private IP:

```bash
ssh 10.0.2.37
```

Try the update check again:

```bash
sudo dnf check-update --refresh
```

It still hangs. Press <kbd>Ctrl</kbd> + <kbd>C</kbd>.

<div class="callout break"><b>Think about it first.</b> The NAT gateway exists and it's working. Why hasn't anything changed?</div>

Nothing sends traffic to it. `{{ns}}-private-rt` still only has the `local` route. Creating a NAT gateway doesn't change any route table: you have to point one at it.

Leave this terminal open.

## Step 3: Send private traffic to the NAT gateway

1. In the VPC console, choose **Route tables**, select `{{ns}}-private-rt`, and open the **Routes** tab.
2. Choose **Edit routes**, then **Add route**.
3. **Destination:** `0.0.0.0/0`
4. **Target:** **NAT Gateway**, then choose `{{ns}}-nat`.
5. Choose **Save changes**.

<figure class="screenshot">
  <img
    src="/images/labs/05-01/nat-route.png"
    alt="Editing {{ns}}-private-rt's routes: a new route from 0.0.0.0/0 to the NAT gateway."
  />
</figure>

`{{ns}}-private-rt` now has two routes. Traffic for `10.0.0.0/16` stays inside the VPC, because the most specific route wins (Lab 0.4). Everything else goes to the NAT gateway.

## Step 4: Try again

Back in the terminal on `{{ns}}-app-1`, ask a website what address it sees you coming from:

```bash
curl https://checkip.amazonaws.com
```

`checkip.amazonaws.com` replies with the public IP your request came from. You'll see one address:

```text
203.0.113.25
```

Your address will be different. It's your NAT gateway's Elastic IP, not anything belonging to `{{ns}}-app-1`. The website never saw your server's private address.

Now the update check:

```bash
sudo dnf check-update --refresh
```

```text
Amazon Linux 2023 repository
Amazon Linux 2023 Kernel Livepatch repository
```

Those two lines mean dnf downloaded the latest list of updates. If any updates are waiting, dnf lists them below; if nothing else appears, the server is already up to date.

<figure class="screenshot">
  <img
    src="/images/labs/05-01/nat-works.png"
    alt="The terminal on {{ns}}-app-1: checkip returns the NAT gateway's public IP, and dnf check-update downloads the repository lists."
  />
</figure>

To install any updates it found:

```bash
sudo dnf upgrade -y
```

`upgrade` installs the newer versions, and `-y` answers yes to its question.

## Step 5: Check it's still private

Your server can reach the internet now. Can the internet reach it?

Look at `{{ns}}-app-1` in the EC2 console. **Public IPv4 address** is still empty. And the NAT gateway's public IP only ever lets replies back in.

From your laptop (not the server), try to connect to the NAT gateway's Elastic IP:

```bash
ssh -o ConnectTimeout=10 ec2-user@YOUR_ELASTIC_IP
```

Replace `YOUR_ELASTIC_IP` with the address you saw in Step 4. `-o ConnectTimeout=10` gives up after 10 seconds instead of the usual two minutes.

After 10 seconds, ssh reports **Connection timed out**. Nothing answers, because there's no connection for the NAT gateway to match it to, so it drops it.

## What it costs, and when to use it

A NAT gateway is the standard way to give private servers internet access, and it's what most companies use. But it's charged by the hour whether or not it's busy, and every GB through it costs extra.

So it's worth asking where the traffic is going. For `{{ns}}-app-1`, a lot of it goes to one place: Amazon Linux's updates, which are stored in S3. In the next lab you'll send that traffic another way, for free.

## Keep or delete

Keep everything for the next lab, including the NAT gateway. If you're stopping for the day, delete the NAT gateway and come back to Step 1 next time: it's quicker than paying for it overnight.

1. In the VPC console, choose **NAT gateways**, select `{{ns}}-nat`, then **Actions**, **Delete NAT gateway**. Type `delete` and confirm.
2. Wait until its **State** is **Deleted**.
3. Choose **Elastic IPs**, select the address it was using, then **Actions**, **Release Elastic IP addresses**. An Elastic IP that isn't attached to anything is still charged.

The route in `{{ns}}-private-rt` shows as **Blackhole** once the NAT gateway is gone, meaning its target no longer exists. When you create a new NAT gateway, edit that route to point at it.

## Summary

- A NAT gateway lets private servers start connections out, and only lets replies back in.
- It goes in a public subnet, with an Elastic IP, because it passes traffic on to the internet gateway.
- It does nothing until a route table sends traffic to it: `0.0.0.0/0` → NAT gateway in `{{ns}}-private-rt`.
- The internet only ever sees the NAT gateway's IP, never your server's.
- It's charged every hour it exists, plus per GB, so delete it when you're not using it.
