---
phase: 6
order: 1
title: One zone is one point of failure
type: lab
time: ~15 min
cost: Free
buildsOn: Lab 5.3
summary: See why everything in one Availability Zone can fail together, and add a second public and private subnet in another zone.
docs:
  - title: "AWS Regions and Availability Zones"
    url: https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-regions-availability-zones.html
  - title: "Subnets for your VPC"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/configure-subnets.html
  - title: "Resilience in Amazon VPC"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/disaster-recovery-resiliency.html
draft: false
questions:
  - q: "Why put the second pair of subnets in <b>eu-west-1b</b>, not eu-west-1a?"
    options:
      - "eu-west-1a is full"
      - "One zone's failure won't take out both"
      - "eu-west-1b is cheaper"
      - "A VPC can only have two subnets per zone"
    correct: 1
    hint: "What is an Availability Zone?"
    explain: "Each Availability Zone is a separate location with its own power, cooling and networking. Spreading across two means one zone's problem leaves the other running."

  - q: "You created <code>{{ns}}-private-b</code> but forgot to associate it with <code>{{ns}}-private-rt</code>. Which route table does it use?"
    options:
      - "{{ns}}-private-rt, because the name matches"
      - "None; it has no routes"
      - "The VPC's main route table"
      - "{{ns}}-public-rt"
    correct: 2
    hint: "Lab 2.3."
    explain: "A subnet you don't associate with a route table uses the main one. Yours only has the local route, so the subnet would be private anyway, but it wouldn't get any route you add to {{ns}}-private-rt later, like the S3 endpoint's."

  - q: "Your new subnets use 10.0.3.0/24 and 10.0.4.0/24. What happens if you try 10.0.2.0/24 for <code>{{ns}}-private-b</code>?"
    options:
      - "It works, because it's in a different zone"
      - "AWS refuses it, because it overlaps {{ns}}-private-a"
      - "AWS moves {{ns}}-private-a to eu-west-1b"
      - "It works, but only for 128 addresses"
    correct: 1
    hint: "Lab 2.2."
    explain: "Subnets in a VPC can't overlap, whichever zone they're in. 10.0.2.0/24 is already {{ns}}-private-a's, so AWS refuses it."
---

**What you'll do:** Find the weak point in what you've built, then add a second public and private subnet in another Availability Zone.

---

## Everything is in one place

Look at what you've built so far. Your public subnet, your private subnet, your server and your NAT gateway were all in one Availability Zone: `eu-west-1a`.

In Phase 0 you learnt that an **Availability Zone** (AZ) is a separate location inside a Region, with its own power, cooling and network. AWS designs them so that a problem in one doesn't spread to the others.

That only helps you if you use more than one. Right now, if `eu-west-1a` has a power cut, a network fault or a flood, your whole application goes with it. Anything that takes everything down when it fails is called a **single point of failure**.

Your application has more than one:

- **One server.** If it crashes, or you need to restart it to install updates, the site is down.
- **One Availability Zone.** If the zone has a problem, everything in it is affected at once.

Zone-wide problems are rare. Servers failing, or needing a restart, happens all the time. Both have the same fix: run more than one copy, in more than one place.

<div class="diagram">
  <img
    src="/images/labs/06-01/two-zones.svg"
    alt="Your VPC spread across two Availability Zones. eu-west-1a has public-a (10.0.1.0/24) and private-a (10.0.2.0/24). eu-west-1b has public-b (10.0.3.0/24) and private-b (10.0.4.0/24). Both public subnets use public-rt; both private subnets use private-rt."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">the same layout, twice: one public and one private subnet in each zone</div>
</div>

This phase does it in three steps: subnets in a second zone (this lab), a server in each zone (Lab 6.2), and one address that sends visitors to whichever servers are working (Lab 6.3).

A subnet lives in exactly one Availability Zone, so a second zone needs its own subnets. Your VPC already covers every zone in the Region (Lab 2.1), so there's nothing to change there.

## Step 1: Create two subnets in eu-west-1b

You can create both in one go.

1. In the VPC console, choose **Subnets**, then **Create subnet**.
2. **VPC ID:** `{{ns}}-vpc`
3. For the first subnet:
    1. **Subnet name:** `{{ns}}-public-b`
    2. **Availability Zone:** the option ending in **(eu-west-1b)**.
    3. **IPv4 subnet CIDR block:** `10.0.3.0/24`
4. Choose **Add new subnet**, and for the second:
    1. **Subnet name:** `{{ns}}-private-b`
    2. **Availability Zone:** the option ending in **(eu-west-1b)**.
    3. **IPv4 subnet CIDR block:** `10.0.4.0/24`
5. Choose **Create subnet**.

<figure class="screenshot">
  <img
    src="/images/labs/06-01/create-private-b.png"
    alt="The second subnet in the Create subnet form: {{ns}}-private-b in eu-west-1b with 10.0.4.0/24."
  />
</figure>

The numbering carries on from where you were: `.1` and `.2` are in zone a, `.3` and `.4` in zone b. Any unused ranges inside `10.0.0.0/16` would work; a pattern just makes them easier to read.

## Step 2: Make public-b public

Both new subnets start on the main route table, which only has the local route. `{{ns}}-public-b` needs the route to the internet gateway, so give it the same route table as `{{ns}}-public-a`.

1. Choose **Route tables** and select `{{ns}}-public-rt`.
2. Open the **Subnet associations** tab, then **Edit subnet associations**.
3. Leave `{{ns}}-public-a` ticked, and tick `{{ns}}-public-b` as well.
4. Choose **Save associations**.

<figure class="screenshot">
  <img
    src="/images/labs/06-01/public-b-association.png"
    alt="Editing {{ns}}-public-rt's subnet associations with {{ns}}-public-a and {{ns}}-public-b both ticked. {{ns}}-public-b still shows the main route table."
  />
</figure>

One route table can serve many subnets. Both public subnets need exactly the same routes, so there's no reason for a second one.

## Step 3: Put private-b with private-a

Do the same for the private side:

1. Select `{{ns}}-private-rt`, open **Subnet associations**, then **Edit subnet associations**.
2. Tick `{{ns}}-private-b` as well as `{{ns}}-private-a`.
3. Choose **Save associations**.

`{{ns}}-private-b` now gets everything `{{ns}}-private-rt` has, including the route to your S3 endpoint from Lab 5.2.

## Check your work

Choose **Subnets**. You should have four subnets in `{{ns}}-vpc`:

| Name | Availability Zone | IPv4 CIDR | Route table |
|---|---|---|---|
| `{{ns}}-public-a` | eu-west-1a | 10.0.1.0/24 | `{{ns}}-public-rt` |
| `{{ns}}-private-a` | eu-west-1a | 10.0.2.0/24 | `{{ns}}-private-rt` |
| `{{ns}}-public-b` | eu-west-1b | 10.0.3.0/24 | `{{ns}}-public-rt` |
| `{{ns}}-private-b` | eu-west-1b | 10.0.4.0/24 | `{{ns}}-private-rt` |

Nothing is running in zone b yet. That's the next lab.

## Keep or delete

Keep everything. Subnets and route tables are free.

## Summary

- A **single point of failure** is anything that takes everything down when it fails.
- Running in one Availability Zone makes the zone a single point of failure.
- A subnet lives in one zone, so each zone needs its own public and private subnets.
- One route table can serve several subnets: both public subnets use `{{ns}}-public-rt`, both private ones use `{{ns}}-private-rt`.
