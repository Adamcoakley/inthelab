---
phase: 5
order: 2
title: A free road to S3
type: lab
time: ~20 min
cost: ~$0.08/hour
costNote: "Charged for as long as the NAT gateway exists. The endpoint is free."
buildsOn: Lab 5.1
summary: Add an S3 gateway endpoint so your server's updates skip the NAT gateway, then prove it by taking the NAT route away.
docs:
  - title: "Gateway endpoints"
    url: https://docs.aws.amazon.com/vpc/latest/privatelink/gateway-endpoints.html
  - title: "Gateway endpoints for Amazon S3"
    url: https://docs.aws.amazon.com/vpc/latest/privatelink/vpc-endpoints-s3.html
  - title: "AWS-managed prefix lists"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/working-with-aws-managed-prefix-lists.html
draft: false
questions:
  - q: "What is the <code>pl-</code> destination in your route table?"
    options:
      - "A private link to one S3 bucket"
      - "A list of S3's IP ranges, kept up to date by AWS"
      - "The NAT gateway's IP address"
      - "A placeholder that does nothing until you add a bucket"
    correct: 1
    hint: "pl is short for something you met in this lab."
    explain: "pl- is a prefix list. It stands for every address range S3 uses in this Region, so a single route can cover all of them, and AWS updates it when S3's addresses change."

  - q: "Both <code>pl-…</code> → endpoint and <code>0.0.0.0/0</code> → NAT gateway match an S3 address. Why does S3 traffic use the endpoint?"
    options:
      - "Endpoints always win over NAT gateways"
      - "The newest route wins"
      - "The more specific route wins"
      - "It doesn't; it uses the NAT gateway"
    correct: 2
    hint: "Lab 0.4."
    explain: "When several routes match, the most specific one wins. 0.0.0.0/0 matches everything, so it's the least specific. S3's ranges in the prefix list are smaller, so they win."

  - q: "You remove the NAT route and leave the endpoint. Which of these still works on <code>app-1</code>?"
    options:
      - "Downloading updates with dnf"
      - "curl https://checkip.amazonaws.com"
      - "Both"
      - "Neither"
    correct: 0
    hint: "Where are Amazon Linux's updates kept?"
    explain: "Amazon Linux's updates are stored in S3, so dnf goes through the endpoint. checkip.amazonaws.com isn't S3, so with no route to the NAT gateway it has nowhere to go and times out."
---

**What you'll do:** Give your VPC a private, free route to S3, called a **gateway endpoint**, and prove that your updates use it.

---

## Where the traffic goes

Look back at the error from Lab 4.5:

```text
Curl error (28): Timeout was reached for https://al2023-repos-eu-west-1-de612dc2.s3.dualstack.eu-west-1.amazonaws.com/...
```

That address has `s3` in it. Amazon Linux keeps its updates in S3, the storage service you used in Lab 3.10. So right now, every update `app-1` downloads leaves your VPC through the NAT gateway, is charged per GB on the way, and comes back in to reach an AWS service in the same Region.

AWS has a shortcut for that.

## Gateway endpoints

A **VPC endpoint** connects your VPC straight to an AWS service, without going through the internet. A **gateway endpoint** is the simplest kind: it's a target you put in a route table, the same way as an internet gateway or a NAT gateway.

There are only two of them, for S3 and for DynamoDB (an AWS database you won't need on this course). They're free: no hourly charge, and no charge per GB.

<div class="diagram">
  <img
    src="/images/labs/05-02/s3-endpoint.svg"
    alt="Traffic to S3 matches the prefix list route and goes through the free gateway endpoint. Everything else matches 0.0.0.0/0 and goes through the NAT gateway."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">S3 traffic takes the free road; everything else still uses the NAT gateway</div>
</div>

## Step 1: Create the endpoint

1. In the VPC console, choose **Endpoints**, then **Create endpoint**.
2. **Name tag:** `{{ns}}-s3-endpoint`
3. **Type:** **AWS services**.
4. **Services:** type `s3` in the search box and press <kbd>Enter</kbd>. Two rows called `com.amazonaws.eu-west-1.s3` appear. Choose the one whose **Type** is **Gateway**.

<figure class="screenshot">
  <img
    src="/images/labs/05-02/s3-gateway-service.png"
    alt="The Services list filtered to com.amazonaws.eu-west-1.s3, with the Gateway type selected."
  />
</figure>

<div class="callout why"><b>What's the Interface one?</b> An <b>interface endpoint</b> is the other kind of VPC endpoint. It puts a network card for the service inside your subnet, and it's charged by the hour, like a NAT gateway. For S3 from inside your VPC, the gateway endpoint does the job for free.</div>

5. **VPC:** `{{ns}}-vpc`
6. **Route tables:** tick `{{ns}}-private-rt`. This is where AWS adds the new route. `public-rt` doesn't need it: nothing in your public subnet downloads much from S3.

<figure class="screenshot">
  <img
    src="/images/labs/05-02/endpoint-route-table.png"
    alt="The route tables list with private-rt ticked, and AWS's note that traffic to S3 will come from private IP addresses."
  />
</figure>

AWS's blue note says that once the endpoint exists, your servers reach S3 from their private addresses, not a public one, and that connections already open may drop. Nothing important is running, so carry on.

7. **Policy:** leave **Full access**. An **endpoint policy** can limit which buckets the endpoint reaches. It works alongside your IAM permissions; it doesn't replace them.
8. Choose **Create endpoint**.

## Step 2: Look at the new route

Open **Route tables**, select `{{ns}}-private-rt`, and open the **Routes** tab. There's a route you didn't type:

<figure class="screenshot">
  <img
    src="/images/labs/05-02/prefix-list-route.png"
    alt="private-rt's routes: pl-6da54004 to the endpoint, 0.0.0.0/0 to the NAT gateway, and 10.0.0.0/16 local."
  />
</figure>

- **Destination `pl-6da54004`:** a **prefix list**, a named set of IP ranges. This one holds every range S3 uses in Ireland, and AWS keeps it up to date, so you never have to. Your ID may be different in another Region.
- **Target `vpce-…`:** your endpoint.

An S3 address matches two routes now: the prefix list, and `0.0.0.0/0`. The most specific route wins (Lab 0.4), and S3's ranges are much smaller than "everything", so S3 traffic goes to the endpoint. Everything else still goes to the NAT gateway.

## Step 3: Prove it

The best way to know the updates use the endpoint is to take the NAT gateway away and see what still works.

1. In `{{ns}}-private-rt`'s **Routes** tab, choose **Edit routes**.
2. Next to `0.0.0.0/0`, choose **Remove**, then **Save changes**.

Connect to `app-1` (replace the IP with yours):

```bash
ssh 10.0.2.37
```

Check for updates:

```bash
sudo dnf check-update --refresh
```

```text
Amazon Linux 2023 repository
Amazon Linux 2023 Kernel Livepatch repository
```

It works, with no route to the NAT gateway. Now try a website that isn't S3:

```bash
curl -m 10 https://checkip.amazonaws.com
```

```text
curl: (28) Connection timed out after 10001 milliseconds
```

<figure class="screenshot">
  <img
    src="/images/labs/05-02/s3-only.png"
    alt="The terminal on app-1: dnf check-update works, and curl to checkip.amazonaws.com times out."
  />
</figure>

Updates reach S3 through the endpoint. Anything else has nowhere to go, like in Lab 4.5.

## Step 4: Put the NAT route back

Your server still needs the internet for things that aren't in S3, including the next lab.

1. In `{{ns}}-private-rt`, choose **Edit routes**, then **Add route**.
2. **Destination:** `0.0.0.0/0`, **Target:** **NAT Gateway**, `{{ns}}-nat`.
3. Choose **Save changes**.

`curl https://checkip.amazonaws.com` on `app-1` returns your NAT gateway's IP again.

<div class="callout why"><b>Do I still need the NAT gateway?</b> For this server, it depends on what else it talks to. If everything it needs is in S3, the endpoint alone is enough, and you've saved yourself a NAT gateway. Most real servers also call other services and websites, so most VPCs have both: the endpoint for S3, and a NAT gateway for the rest. Checking what goes through your NAT gateway, and whether an endpoint could take it, is one of the easiest ways to cut an AWS bill.</div>

## Keep or delete

Keep the endpoint. It's free, and it'll be useful for every server you build from now on.

Keep the NAT gateway for the next lab. If you're stopping for the day, delete it and release its Elastic IP, as in Lab 5.1.

## Summary

- Amazon Linux keeps its updates in S3, so a lot of a server's traffic is to S3.
- A gateway endpoint gives your VPC a free, private route to S3 (or DynamoDB).
- It adds a prefix-list route to the route tables you choose.
- The prefix list is more specific than `0.0.0.0/0`, so S3 traffic takes the endpoint.
- With only the endpoint, updates work and the rest of the internet doesn't.
