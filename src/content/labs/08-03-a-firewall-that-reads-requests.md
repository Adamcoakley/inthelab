---
phase: 8
order: 3
title: A firewall that reads requests
type: lab
time: ~40 min
cost: ~$0.07/hour
costNote: "About $0.01 for AWS WAF, and the rest for the load balancer and servers."
buildsOn: Lab 8.2
summary: Protect the load balancer with AWS WAF, block an attack-shaped request with an AWS managed rule group, and limit how fast one address can send requests.
docs:
  - title: "What is AWS WAF?"
    url: https://docs.aws.amazon.com/waf/latest/developerguide/what-is-aws-waf.html
  - title: "Creating a protection pack (web ACL)"
    url: https://docs.aws.amazon.com/waf/latest/developerguide/web-acl-creating.html
  - title: "AWS managed rule groups: core rule set"
    url: https://docs.aws.amazon.com/waf/latest/developerguide/aws-managed-rule-groups-baseline.html
  - title: "Rate-based rule statement"
    url: https://docs.aws.amazon.com/waf/latest/developerguide/waf-rule-statement-type-rate-based.html
  - title: "AWS WAF pricing"
    url: https://aws.amazon.com/waf/pricing/
draft: false
questions:
  - q: "What can AWS WAF see that a security group can't?"
    options:
      - "Nothing; they do the same job"
      - "What's inside each HTTP request"
      - "Which Availability Zone a server is in"
      - "Your SSH keys"
    correct: 1
    hint: "Security groups work with IP addresses and ports."
    explain: "A security group only sees addresses and ports: it can allow port 443 from anyone, but it can't tell a normal visit from an attack. AWS WAF reads each web request and can block it based on what's in it."

  - q: "After adding the rate-based rule, your own testing gets 403 Forbidden for a few minutes. Why?"
    options:
      - "The certificate expired"
      - "You sent more requests than the limit allows"
      - "The load balancer is out of capacity"
      - "The core rule set blocks everything from CloudShell"
    correct: 1
    hint: "What was the rule counting?"
    explain: "A rate-based rule counts requests from each IP address over a time window. Go over the limit and that address is blocked until its rate falls back under it. That's the rule doing its job, on you."

  - q: "WAF blocks a request. Does it reach your servers?"
    options:
      - "Yes, and the servers reject it"
      - "No, the load balancer answers with a 403"
      - "It reaches one server, chosen at random"
      - "It waits in a queue"
    correct: 1
    hint: "Where is the protection pack attached?"
    explain: "The protection pack is attached to the load balancer, so blocked requests are stopped there. Your servers never see them, and they don't count towards the requests that make the group scale."
---

**What you'll do:** Put **AWS WAF** in front of your site, watch it block a request that looks like an attack, and limit how fast one address can send requests.

---

## What security groups can't see

`{{ns}}-alb-sg` allows HTTPS from anyone, because it's a public website. A security group only sees **addresses and ports**. A normal visitor and someone trying to break into your app look identical to it: both are connections to port 443.

A **web application firewall** reads each web request: the address, the query string, the headers, the body. It can block a request because of what's in it. **AWS WAF** is AWS's web application firewall. You attach it to a load balancer, and it checks every request before the load balancer passes it on.

<div class="diagram">
  <img
    src="/images/labs/08-03/waf.svg"
    alt="Requests reach the load balancer. AWS WAF checks each one against its rules. Normal requests go on to the servers; a request containing a script, or one address sending too many, is answered with 403 Forbidden and never reaches a server."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">WAF reads each request at the front door; blocked ones never reach a server</div>
</div>

The rules live in a **protection pack**, also called a **web ACL** (web access control list). You can write your own rules, or use **AWS managed rule groups**: sets of rules AWS writes and keeps up to date for common attacks.

<div class="callout break"><b>This costs money.</b> AWS WAF is charged by the hour while a protection pack exists, plus a small amount per million requests. For this lab that's about $0.01 an hour. You'll delete it at the end.</div>

## Step 1: Create a protection pack

1. Open **WAF & Shield** (search for `WAF`). Check the Region is **Europe (Ireland)**.
2. Choose **Protection packs (web ACLs)**, then **Create protection pack (web ACL)**.
3. **App category:** **Other**. **App focus:** **Web**.
4. Choose **Add resources**, then **Add regional resources**. Tick your load balancer `{{ns}}-alb`, and choose **Add**.

<figure class="screenshot">
  <img
    src="/images/labs/08-03/add-resource.png"
    alt="The protection pack form: app focus Web, and the Application Load Balancer added as the resource to protect."
  />
</figure>

5. Under **Choose initial protections**, choose **Build your own pack**. A panel opens on the right.

<div class="callout why"><b>Why not the recommended one?</b> Look at the estimated costs under each choice. When this lab was written, the recommended pack was about $57 a month and building your own was about $12. You only need one set of rules to see how this works.</div>

6. In the panel, choose **AWS-managed rule group**, then **Next**. Under **Free**, choose **Core rule set**, then **Add rule**. It covers common attacks, such as requests that try to slip a script into your page. Its full name is `AWSManagedRulesCommonRuleSet`.

<figure class="screenshot">
  <img
    src="/images/labs/08-03/rules.png"
    alt="The rules panel with AWSManagedRulesCommonRuleSet saved."
  />
</figure>

7. **Name:** `{{ns}}-web-protection`
8. Choose **Create protection pack (web ACL)**.

You didn't choose what happens to requests that match no rule. By default they're **allowed**, which is what a public website needs.

A message at the top says the pack is being **associated** with your load balancer. Wait until it says that succeeded, usually within a minute.

## Step 2: Send something that looks like an attack

One of the oldest web attacks is **cross-site scripting**: getting a site to include someone else's script in its page, where it runs in visitors' browsers. A request with `<script>` in the query string is a classic first try.

Your app doesn't do anything with the query string, so it isn't actually vulnerable. But WAF doesn't know that, and on a real app it could be.

In CloudShell, save your load balancer's DNS name first:

```bash
SITE=https://{{ns}}-alb-1234567890.eu-west-1.elb.amazonaws.com
```

Then send a normal request. `-k` tells curl not to check the certificate: you made it yourself in Lab 8.2, so you already know it isn't signed by anyone curl trusts. `-w "%{http_code}\n"` makes curl print just the status code:

```bash
curl -sk -o /dev/null -w "%{http_code}\n" $SITE
```

```text
200
```

Now the same page with a script in the query string. `--get --data-urlencode` adds it to the address safely:

```bash
curl -sk -o /dev/null -w "%{http_code}\n" --get --data-urlencode "q=<script>alert(1)</script>" $SITE
```

```text
403
```

**403 Forbidden**: WAF blocked it. The request never reached your servers.

<figure class="screenshot">
  <img
    src="/images/labs/08-03/blocked.png"
    alt="CloudShell: a normal request returns 200; the request with a script in the query string returns 403."
  />
</figure>

Open the protection pack and look at its dashboard or sampled requests. After a few minutes, your blocked request appears, with the rule that blocked it (a rule with **CrossSiteScripting** in its name).

## Step 3: Slow down anyone sending too much

Some problems aren't one bad request, but too many: someone guessing passwords, or a script hammering your site. A **rate-based rule** counts requests from each IP address over a time window, and blocks an address that goes over the limit until its rate drops.

1. Select `{{ns}}-web-protection`, then in the panel on the right choose **Manage rules**, then **Add rule**.
2. Choose **Custom rule**, **Next**, then **Rate-based rule**, **Next**.
3. **Action:** **Block**.
4. **Rule name:** `too-many-requests`
5. **Rate limit:** `100`. **Evaluation window:** **1 minute**. So: more than 100 requests in a minute from one address is too many.
6. Choose **Add rule**.

<figure class="screenshot">
  <img
    src="/images/labs/08-03/rate-rule.png"
    alt="A rate-based rule named too-many-requests: action Block, limit 100, evaluation window 1 minute."
  />
</figure>

Wait a minute for it to apply. Then send 2,000 requests as fast as CloudShell can, and count the status codes. It takes about half a minute:

```bash
for i in $(seq 2000); do curl -sk -o /dev/null -w "%{http_code}\n" $SITE; done | sort | uniq -c
```

- `$(seq 2000)` counts from 1 to 2,000, so the loop runs 2,000 times.
- `sort | uniq -c` groups the identical lines and counts them.

<figure class="screenshot">
  <img
    src="/images/labs/08-03/rate-limited.png"
    alt="CloudShell: of 2,000 requests, 295 returned 200 and 1,705 returned 403."
  />
</figure>

The first few hundred get `200`, and the rest get `403`. Your numbers will be different.

<div class="callout break"><b>Think about it first.</b> The limit is 100. Why did more than 100 get through?</div>

WAF doesn't check the count on every request. It adds up the totals every few seconds, so there's a short delay before the block starts. In our tests, 400 requests sent in 7 seconds **all** got through, and the block came just after. A rate-based rule stops a flood that keeps going. It isn't an exact counter.

Wait a minute or two, and a single request gets `200` again: your rate has dropped under the limit.

## Step 4: Why at the load balancer

Every request WAF blocks is answered by the load balancer, with a **403**. Your servers never see it. That means:

- A blocked attack never touches your app's code.
- Blocked floods don't count towards the requests per server from Lab 7.4, so they don't make the group launch servers you're paying for.

## End of Phase 8

Your application now has:

- A name in Route 53 that follows the load balancer.
- HTTPS, with HTTP redirected to it.
- A web application firewall that blocks common attacks and slows down floods.

It's the same set of AWS pieces many real websites run on. To open it to the public, you'd add a real domain and a certificate from ACM, as in the optional sections of Labs 8.1 and 8.2.

## Keep or delete

WAF and the load balancer are charged by the hour.

1. Open `{{ns}}-web-protection`. Remove `{{ns}}-alb` from its protected resources, then delete the protection pack.
2. Set `{{ns}}-app-asg` to 0, and delete `{{ns}}-alb`, as at the end of Phase 7.

3. In **Route 53**, open `{{ns}}-lab.test`, delete the `app` record, then delete the hosted zone. Within 12 hours of creating it, it costs nothing.
4. Once the load balancer is gone, delete the certificate in **Certificate Manager**. It's free, but you don't need it again.

If you used a real domain, keep its hosted zone and certificate for as long as you use the name. The zone costs $0.50 a month.

## Summary

- Security groups see addresses and ports; a web application firewall reads the requests.
- AWS WAF rules live in a protection pack (web ACL), attached to the load balancer.
- AWS managed rule groups, like the core rule set, block common attacks without you writing rules.
- A rate-based rule blocks an IP address that sends too many requests in a time window.
- Blocked requests get 403 Forbidden from the load balancer and never reach your servers.
