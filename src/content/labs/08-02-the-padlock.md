---
phase: 8
order: 2
title: The padlock
type: lab
time: ~50 min
cost: ~$0.06/hour
costNote: "For the load balancer and servers. The certificate is free."
buildsOn: Lab 8.1
summary: Ask AWS for a certificate and get refused, make your own, put your site on HTTPS, and find out what makes a browser trust one certificate and not another.
docs:
  - title: "Importing certificates into ACM"
    url: https://docs.aws.amazon.com/acm/latest/userguide/import-certificate.html
  - title: "Services integrated with ACM"
    url: https://docs.aws.amazon.com/acm/latest/userguide/acm-services.html
  - title: "AWS Certificate Manager DNS validation"
    url: https://docs.aws.amazon.com/acm/latest/userguide/dns-validation.html
  - title: "Create an HTTPS listener for your Application Load Balancer"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/create-https-listener.html
  - title: "Listener rules: redirect actions"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/rule-action-types.html
draft: false
questions:
  - q: "What does a certificate prove to a visitor's browser?"
    options:
      - "That the site has no bugs"
      - "That the server really owns that name"
      - "That the visitor is logged in"
      - "That the site is hosted in AWS"
    correct: 1
    hint: "Without it, how would you know you weren't talking to an impostor?"
    explain: "Encryption alone isn't enough: you could be encrypting your traffic to the wrong server. The certificate, signed by an authority the browser trusts, proves the name."

  - q: "curl says <code>self-signed certificate</code> and stops. Is the connection to your site unable to use encryption?"
    options:
      - "Yes, self-made certificates can't encrypt"
      - "No, but curl can't tell who it's talking to"
      - "Yes, port 443 is closed"
      - "No, the load balancer is unhealthy"
    correct: 1
    hint: "HTTPS does two jobs. Which one failed?"
    explain: "HTTPS gives you privacy and identity. A self-signed certificate can encrypt as well as any other, but you signed it yourself, so it proves nothing to a stranger. curl refuses rather than send data to somebody it can't identify."

  - q: "Is the traffic between the load balancer and your servers encrypted?"
    options:
      - "Yes, the certificate covers it"
      - "No, HTTPS ends at the load balancer"
      - "Only in eu-west-1a"
      - "Only for the health checks"
    correct: 1
    hint: "What's the target group's protocol?"
    explain: "This is called terminating TLS at the load balancer. The target group still uses HTTP on port 80. That's common, because that part never leaves your private network, but you can also use HTTPS to the servers if a rule requires encryption all the way."
---

**What you'll do:** Put your site on HTTPS, find out why some certificates are trusted and others aren't, then make sure nobody ends up on plain HTTP.

---

## What HTTPS adds

In Lab 0.2 you met **HTTPS**: HTTP sent inside an encrypted connection, on port 443. The encryption uses **TLS** (Transport Layer Security). It does two jobs:

- **Privacy:** nobody between the browser and the site can read or change what's sent.
- **Identity:** the browser can check it's talking to the real site, not an impostor.

The second job is done by a **certificate**: a small file that says "this key belongs to `app.example.com`", signed by a **certificate authority** that browsers trust. A certificate authority only signs it once you've proved you control the name.

**AWS Certificate Manager** (ACM) stores certificates for your load balancers. It can also issue them, free, for domains you own.

## Step 1: Ask for a certificate

See what happens when you ask for one for your made-up name. The certificate must be in the same Region as the load balancer.

1. Check the Region at the top of the console is **Europe (Ireland)**.
2. Open **Certificate Manager**, then choose **Request**.
3. **Certificate type:** **Request a public certificate**. Choose **Next**.
4. **Fully qualified domain name:** `app.{{ns}}-lab-YOUR_DIGITS.test`, the name you made in Lab 8.1, with your own digits.
5. **Validation method:** **DNS validation**. Leave everything else, and choose **Request**.

AWS accepts the request. Refresh the page after a minute: the status is **Failed**.

<figure class="screenshot">
  <img
    src="/images/labs/08-02/cert-failed.png"
    alt="The requested certificate for the made-up name, with the status Failed."
  />
</figure>

<div class="callout break"><b>Think about it first.</b> The certificate would be signed by Amazon, and every browser trusts Amazon's certificates. Why should it be refused?</div>

A trusted certificate is a promise: Amazon checked that you control this name. Nobody can own a `.test` name, so there's nothing to check. If authorities signed names without checking, anyone could get a certificate for your bank.

Select the failed certificate and choose **Delete**.

## Step 2: Make your own

You can sign a certificate yourself. That's called a **self-signed certificate**. It works for encryption, but nobody else has vouched for the name. People use them for testing and for tools inside a company.

In CloudShell, save your name and address again. It forgets them when it's been idle for 20 to 30 minutes, so if a command below complains about the name or address, run these two lines again:

```bash
NAME=app.{{ns}}-lab-YOUR_DIGITS.test
IP=YOUR_IP
```

`YOUR_IP` is one of your load balancer's addresses, from Step 3 of Lab 8.1. If you've made a new load balancer since then, look it up again.

Now make the certificate:

```bash
openssl req -x509 -newkey rsa:2048 -nodes -days 30 \
  -keyout lab.key -out lab.crt \
  -subj "/CN=$NAME" \
  -addext "subjectAltName=DNS:$NAME"
```

- `openssl` is a common tool for keys and certificates. `req -x509` makes a self-signed certificate.
- `-newkey rsa:2048` makes a new pair of keys, 2,048 bits long. `-nodes` leaves the private key without a password, which ACM needs.
- `-days 30` is how long it's valid.
- `-keyout` and `-out` name the two files.
- The last two lines give the name it's for. Browsers check the second one, `subjectAltName`.

It prints dots while it works. Look at what you made:

```bash
openssl x509 -in lab.crt -noout -subject -issuer
```

```text
subject=CN=app.{{ns}}-lab-48213907.test
issuer=CN=app.{{ns}}-lab-48213907.test
```

The **subject** is who the certificate is for. The **issuer** is who signed it. Here they're the same: you vouched for yourself.

There are two files. `lab.crt` is the certificate, and it's public: the load balancer shows it to every visitor. `lab.key` is the **private key**, and it's secret: anyone who has it can pretend to be your site.

## Step 3: Give it to AWS

Still in CloudShell, import both files into ACM:

```bash
aws acm import-certificate --certificate fileb://lab.crt --private-key fileb://lab.key --region eu-west-1
```

`fileb://` tells the AWS CLI to read the file's contents. It prints a `CertificateArn`, the certificate's full name in AWS.

ACM has its own copy now, so delete the private key:

```bash
rm lab.key
```

Keep `lab.crt`: you'll use it in Step 6. In the console, the certificate list shows your name with the type **Imported** and the status **Issued**.

<figure class="screenshot">
  <img
    src="/images/labs/08-02/cert-imported.png"
    alt="The certificate list with the imported certificate for the made-up name."
  />
</figure>

## Step 4: Add an HTTPS listener

1. Open **Load Balancers**, select `{{ns}}-alb`, and open the **Listeners and rules** tab.
2. Choose **Add listener**.
3. **Protocol:** **HTTPS**. **Port:** `443`.
4. Leave **Pre-routing action** as it is. **Routing action:** **Forward to target groups**, then `{{ns}}-app-tg`. The servers don't change: the load balancer still talks to them over HTTP on port 80.
5. Under **Secure listener settings**, leave the **Security policy** as recommended. It decides which versions of TLS the load balancer accepts.
6. **Default SSL/TLS server certificate:** **From ACM**, then the certificate for your name.
7. Choose **Add listener**.

<figure class="screenshot">
  <img
    src="/images/labs/08-02/https-listener.png"
    alt="Secure listener settings: the recommended security policy, and From ACM chosen with the certificate for app.{{ns}}-lab-48213907.test."
  />
</figure>

## Step 5: Try it

In CloudShell, use the same `--resolve` trick as Lab 8.1, with port `443` this time.

```bash
curl -sS -m 10 --resolve $NAME:443:$IP https://$NAME
```

`-S` shows errors, which `-s` alone would hide. After 10 seconds, curl gives up:

```text
curl: (28) Connection timed out after 10001 milliseconds
```

<div class="callout break"><b>Think about it first.</b> The certificate is there and the listener exists. It's timing out. Where have you seen that before?</div>

It's the security group again. `{{ns}}-alb-sg` allows port 80, and nothing else. Connections to 443 are dropped before they reach the listener.

1. Open **Security Groups**, select `{{ns}}-alb-sg`, and choose **Edit inbound rules**.
2. Choose **Add rule**. **Type:** **HTTPS**, **Source type:** **Anywhere-IPv4**.
3. Choose **Save rules**.

## Step 6: Who do you trust?

Run the same command again. You get a different error:

```text
curl: (60) SSL certificate OpenSSL verify result: self-signed certificate (18)
```

If it says **Could not connect to server** instead, the listener is still starting. Wait a few seconds and try again.

That's progress. The connection reached the load balancer, which showed your certificate, and curl refused it. curl has a list of certificate authorities it trusts, and you aren't on it.

You know this certificate is real, because you made it. Tell curl to trust it, just for this request:

```bash
curl -sS --cacert lab.crt --resolve $NAME:443:$IP https://$NAME
```

```text
Hello from ip-10-0-4-87 (eu-west-1b)
```

<figure class="screenshot">
  <img
    src="/images/labs/08-02/curl-trust.png"
    alt="CloudShell: curl refuses the self-signed certificate, then succeeds once told to trust lab.crt."
  />
</figure>

`--cacert lab.crt` adds your certificate to the ones curl trusts. That's HTTPS working in full: encrypted, and curl has checked the name.

Now see what a browser says. Open the load balancer's own DNS name with `https://`:

```text
https://{{ns}}-alb-1234567890.eu-west-1.elb.amazonaws.com
```

The browser stops you with a warning that the connection isn't private. In Chrome the small print says `ERR_CERT_AUTHORITY_INVALID`: the authority behind the certificate isn't one it knows. It has two complaints: nobody it trusts signed the certificate, and the name in the certificate isn't the name in the address bar. Since this is your own site, you can continue (under **Advanced**) and see your page.

<div class="callout why"><b>Only click past this warning on a site you made yourself.</b> Anywhere else, it may mean somebody is between you and the real site.</div>

<div class="diagram">
  <img
    src="/images/labs/08-02/tls-ends.svg"
    alt="The browser connects to the load balancer over HTTPS on port 443, encrypted using the certificate in ACM. The load balancer connects to the servers over HTTP on port 80 inside the private network."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">HTTPS from the visitor to the load balancer; HTTP inside your VPC</div>
</div>

The encryption ends at the load balancer: it decrypts each request and sends it on to a server over plain HTTP, inside your VPC. This is called **terminating TLS** at the load balancer. It's common, because that part never leaves your private network and the servers don't need certificates. If a rule says traffic must be encrypted all the way, you'd use HTTPS between the load balancer and the servers too.

## Step 7: Send HTTP visitors to HTTPS

Plain `http://` still works, unencrypted. Anyone who types the name without `https://` lands there. Make the HTTP listener redirect them instead:

1. Open the load balancer's **Listeners and rules** tab, and select the **HTTP:80** listener.
2. Choose **Manage listener**, then **Edit listener**.
3. **Routing action:** **Redirect to URL**.
4. Choose **URI parts**. **Protocol:** **HTTPS**, **Port:** `443`.
5. **Status code:** **301 - Permanently moved**.
6. Choose **Save changes**.

<figure class="screenshot">
  <img
    src="/images/labs/08-02/redirect.png"
    alt="The HTTP listener's default action: redirect to HTTPS, port 443, status code 301."
  />
</figure>

Check it in CloudShell. `-I` asks for the headers only, so you can see the redirect itself:

```bash
curl -sI --resolve $NAME:80:$IP http://$NAME
```

The first line is `HTTP/1.1 301 Moved Permanently`, and a `Location:` line gives the HTTPS address. (If the first line says `501`, the change hasn't reached the load balancer yet. Wait a few seconds and try again.) A **301** tells the browser the page has moved for good, so it goes straight to HTTPS next time.

## Optional: with a domain you own

On a real site you'd use a certificate that browsers trust, and ACM gives you one for free. The start is the same as Step 1, with your real name. Then:

1. The status is **Pending validation**. ACM gives you a **CNAME** record with a long random name to add to your domain's DNS. Only someone who controls the domain could add it, so it proves the name is yours.
2. If your DNS is in Route 53, open the certificate and choose **Create records in Route 53**, and ACM adds it for you.
3. The status changes to **Issued**, often within a few minutes.
4. On the load balancer's HTTPS listener, choose the new certificate.

There's no warning, and you get the padlock. Leave the CNAME record where it is: ACM checks it again to **renew the certificate by itself**. An imported certificate, like the one you made, is never renewed for you.

## Keep or delete

Keep the certificate: it's free, and the next lab uses it. Keep the load balancer too, or if you're stopping for the day, set the group to 0 and delete the load balancer as before. When you recreate it, add the HTTPS listener and the redirect again.

## Summary

- HTTPS is HTTP inside TLS, on port 443. It gives privacy, and proves the site's identity.
- A certificate authority only signs a certificate once you've proved you control the name.
- A self-signed certificate encrypts, but proves nothing to strangers, so browsers and curl refuse it.
- With a real domain, ACM issues trusted certificates for free and renews them.
- A listener on 443 also needs a security group rule for 443.
- TLS ends at the load balancer; inside your VPC, the servers still use HTTP.
- Redirect HTTP to HTTPS with a 301, so nobody stays on plain HTTP.
