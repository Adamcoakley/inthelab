---
phase: 6
order: 2
title: A server in each zone
type: lab
time: ~20 min
cost: ~$0.02/hour
costNote: "For two t3.micro servers."
buildsOn: Lab 6.1
summary: Clear out a broken route, then launch a second copy of your app server in the other Availability Zone.
docs:
  - title: "Amazon Machine Images in Amazon EC2"
    url: https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/AMIs.html
  - title: "Configure route tables"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Route_Tables.html
  - title: "NAT gateways"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/vpc-nat-gateway.html
draft: false
questions:
  - q: "What does <b>Blackhole</b> mean next to a route?"
    options:
      - "The route sends traffic to the internet"
      - "Its target is gone, so traffic is dropped"
      - "The route is turned off until you reboot"
      - "The route only works for S3"
    correct: 1
    hint: "What did you delete at the end of Phase 5?"
    explain: "The route still points at the NAT gateway you deleted. Traffic that matches it has nowhere to go, so it's dropped. Removing the route tidies the table and makes it honest about what works."

  - q: "You launched <code>{{ns}}-app-2</code> from the plain Amazon Linux image instead of your AMI. It's running, but the website never appears. Why?"
    options:
      - "Plain Amazon Linux can't run in eu-west-1b"
      - "The app isn't on it, and can't be downloaded"
      - "The security group blocks it"
      - "The subnet is wrong"
    correct: 1
    hint: "What's inside your AMI that isn't in the plain one?"
    explain: "Your AMI has the hello app installed and set to start on boot. A plain image doesn't, and a server in a private subnet with no NAT gateway can't download it. That's exactly why you made an AMI in Lab 3.11."

  - q: "With a server in each zone, a visitor types one of their private IPs into a browser. What happens?"
    options:
      - "They see the site from that server"
      - "They see the site from whichever server is less busy"
      - "Nothing: private IPs can't be reached from the internet"
      - "AWS redirects them to the other zone"
    correct: 2
    hint: "Lab 4.3."
    explain: "10.0.x.x addresses only exist inside your VPC. Nobody on the internet can reach them. You need one public address in front of both servers, which is the next lab."
---

**What you'll do:** Tidy up a route that points at nothing, then launch a second app server, `{{ns}}-app-2`, in `eu-west-1b`.

---

## Start your app server

If you stopped `{{ns}}-app-1` at the end of Phase 5, start it again: in the EC2 console, select it, then choose **Instance state**, **Start instance**.

## Step 1: Clear out the broken route

At the end of Phase 5 you deleted the NAT gateway but left its route in `{{ns}}-private-rt`. Have a look at it.

1. In the VPC console, choose **Route tables**, select `{{ns}}-private-rt`, and open the **Routes** tab.

<figure class="screenshot">
  <img
    src="/images/labs/06-02/blackhole-route.png"
    alt="{{ns}}-private-rt's routes: the S3 prefix list to the endpoint (Active), 0.0.0.0/0 to the deleted NAT gateway (Blackhole), and the local route (Active)."
  />
</figure>

The `0.0.0.0/0` route shows **Blackhole**. A **blackhole route** is one whose target no longer exists. Traffic that matches it isn't sent anywhere: it's dropped.

It isn't doing any harm, but a route that looks like it works and doesn't is the kind of thing that wastes an afternoon later. Remove it:

2. Choose **Edit routes**.
3. Next to `0.0.0.0/0`, choose **Remove**, then **Save changes**.

`{{ns}}-private-rt` is back to two routes: `local`, and the S3 endpoint.

<div class="callout why"><b>What about a NAT gateway in each zone?</b> In Lab 5.1 you put one NAT gateway in <code>{{ns}}-public-a</code>. With servers in both zones, that NAT gateway would be a single point of failure for zone b too: if zone a went down, servers in zone b would lose their way out. The fix is a NAT gateway in each zone, with a route table per private subnet, or the <b>Regional</b> mode you saw in Lab 5.1, which spreads one NAT gateway across zones for you. Your app doesn't need the internet (its updates come through the S3 endpoint), so you won't add one now.</div>

## Step 2: Launch app-2 from your AMI

This is the same AMI you used for `{{ns}}-app-1` in Lab 4.3. It already has the app installed and set to start on boot, so the new server doesn't need to download anything.

1. In the EC2 console, choose **AMIs**.
2. Select `{{ns}}-web-ami`, then choose **Launch instance from AMI**.
3. **Name:** `{{ns}}-app-2`
4. **Instance type:** `t3.micro`
5. **Key pair:** **Proceed without a key pair**. You connect with Session Manager now (Lab 5.3), so you don't need one.

Under **Network settings**, choose **Edit**:

6. **VPC:** `{{ns}}-vpc`
7. **Subnet:** `{{ns}}-private-b`. Check the line underneath says **eu-west-1b**.
8. **Auto-assign public IP:** **Disable**
9. **Firewall (security groups):** **Select existing security group**, then `{{ns}}-app-sg`.

<figure class="screenshot">
  <img
    src="/images/labs/06-02/app-2-network.png"
    alt="Network settings for {{ns}}-app-2: subnet {{ns}}-private-b in eu-west-1b, public IP disabled, and {{ns}}-app-sg selected."
  />
</figure>

Both servers share one security group. They do the same job, so they need the same rules, and when you change the rules in the next lab, both get the change.

10. Open **Advanced details**. **IAM instance profile:** `{{ns}}-ssm-role`. This lets you use Session Manager on `{{ns}}-app-2` whenever it has a way out, the same as `{{ns}}-app-1`.
11. Choose **Launch instance**.

## Step 3: Check your work

Choose **Instances**. You have two app servers, in different zones:

<figure class="screenshot">
  <img
    src="/images/labs/06-02/two-servers.png"
    alt="The instances list: {{ns}}-app-1 in eu-west-1a and {{ns}}-app-2 in eu-west-1b, both running."
  />
</figure>

| Name | Availability Zone | Private IP |
|---|---|---|
| `{{ns}}-app-1` | eu-west-1a | `10.0.2.x` |
| `{{ns}}-app-2` | eu-west-1b | `10.0.4.x` |

Each private IP comes from its own subnet's range: `10.0.2.x` from `{{ns}}-private-a`, `10.0.4.x` from `{{ns}}-private-b`.

## Two servers, no way in

You have two copies of your app now, in two zones. But nobody can use either of them:

- They have no public IPs, so nobody on the internet can reach them.
- `{{ns}}-app-sg` has no inbound rules (Lab 5.3), so nothing inside the VPC can reach them either.
- Even if people could reach them, you'd be handing out two addresses, and you'd need to tell everyone which to use when one is down.

What you need is a single public address that sits in front of both servers, sends each visitor to one that's working, and stops sending them to one that isn't. That's a **load balancer**, and it's the next lab.

## Keep or delete

Keep both servers for the next lab. If you're stopping for the day, stop them (**Instance state**, **Stop instance**) and start them again next time.

## Summary

- A **blackhole** route points at something that no longer exists, so matching traffic is dropped.
- An AMI lets you launch an identical server in any zone, with nothing to download.
- Servers that do the same job share a security group.
- Two servers need one front door: a load balancer.
