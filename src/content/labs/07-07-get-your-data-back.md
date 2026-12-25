---
phase: 7
order: 7
title: Get your data back
type: lab
time: ~50 min
cost: ~$0.06/hour
costNote: "For two small databases and one server. Everything is deleted at the end."
buildsOn: Lab 7.6
summary: Delete every order by mistake, on purpose. Then bring them back from a backup, point the shop at the new database, and find out exactly what you lost.
docs:
  - title: "Introduction to backups in Amazon RDS"
    url: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_WorkingWithAutomatedBackups.html
  - title: "Restoring to a DB instance"
    url: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_RestoreFromSnapshot.html
  - title: "Restoring a DB instance to a specified time"
    url: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_PIT.html
  - title: "Amazon RDS for MySQL pricing"
    url: https://aws.amazon.com/rds/mysql/pricing/
draft: false
questions:
  - q: "You restored a snapshot, and the new database is <b>Available</b>. The shop still says there are no orders. Why?"
    options:
      - "The restore failed"
      - "The shop still connects to the old database"
      - "The snapshot was empty"
      - "The shop needs a new server"
    correct: 1
    hint: "Where does the shop get the database's address?"
    explain: "A restore never touches the database you have. It makes a new one, with a new address. Until something tells the app about it, the app goes on using the old one."

  - q: "A snapshot was taken at 02:00. Someone deletes the orders at 11:40. Automated backups are on. What loses the least data?"
    options:
      - "Restoring the 02:00 snapshot"
      - "Restoring to 11:39"
      - "Restoring to 11:41"
      - "Restarting the database"
    correct: 1
    hint: "You want everything up to the mistake, but not the mistake."
    explain: "Automated backups can restore to any second in the period you keep. Choose the last moment before the mistake. The snapshot works too, but every order between 02:00 and 11:40 would be gone."

  - q: "You delete a test database and leave the boxes in the dialog as they are. What happens?"
    options:
      - "Everything is gone, and you pay nothing more"
      - "Backups are kept, and they can cost money"
      - "The database is only paused"
      - "The app servers are deleted too"
    correct: 1
    hint: "Two boxes are already ticked."
    explain: "RDS assumes you care about your data, so it keeps a final snapshot and the automated backups unless you untick both. That's right for a real database, and a small surprise on the bill for a test one."
---

**What you'll do:** Lose your data, get it back, and find out what a backup can't save.

---

## The failure that copies itself

You've survived a lot of failures by now. A server died, and another took over. A whole zone went dark, and the site stayed up. Each time, you had two of something.

That doesn't help with this one: somebody deletes the wrong thing. If you had ten copies of the database, all ten would do as they were told.

For that you need the data **as it was before**. RDS has two ways to keep it:

- **Automated backups** are made for you. RDS copies the database once a day, and saves every change about every five minutes in between. It keeps them for as many days as you choose. The Sandbox template chose one.
- **Snapshots** are made when you ask. A snapshot is the whole database at one moment, and it stays until you delete it.

<div class="diagram">
  <img
    src="/images/labs/07-07/restore.svg"
    alt="A timeline. Coffee, tea and cake are ordered, then a snapshot is taken. A scone is ordered, then every order is deleted by mistake. Restoring the snapshot makes a second database, inthelab-db-restored, with coffee, tea and cake. The scone is lost."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">a restore makes a new database, with the data as it was</div>
</div>

You need the shop from Lab 7.6, with a few orders in it. If you stopped the database or the server, start them.

## Step 1: Take a snapshot

This is what you'd do just before anything risky, like an upgrade.

1. In **Aurora and RDS**, choose **Databases**, and select `{{ns}}-db`.
2. Choose **Actions**, then **Take snapshot**.
3. **Snapshot name:** `{{ns}}-db-before`. Choose **Take snapshot**.

It takes a few minutes. The shop keeps working while it runs. Wait until the snapshot says **Available**.

Then order one more thing, so there's something the snapshot doesn't have: a `scone`.

## Step 2: Make the mistake

Could the shop itself lose your orders? Go to `{{ns}}-db-shell` and connect as the shop's user. Paste its password when it asks. It's in Secrets Manager: open `{{ns}}-shop-db` and choose **Retrieve secret value**.

```bash
mysql -h {{ns}}-db.abc123xyz.eu-west-1.rds.amazonaws.com -u shop_app -p
```

<div class="callout break"><b>Predict:</b> what will this do?</div>

```sql
DELETE FROM shop.orders;
```

```text
ERROR 1142 (42000): DELETE command denied to user 'shop_app'@'10.0.2.202' for table 'orders'
```

You only gave it `SELECT` and `INSERT`. A bug in the shop, or someone who breaks into it, can't empty the table.

People can, though. Type `exit`, connect again as `admin`, and run the same command:

```sql
DELETE FROM shop.orders;
```

```text
Query OK, 4 rows affected (0.01 sec)
```

It didn't ask if you were sure. Someone meant to delete one order, and left out the part that says which one: `WHERE id = 4`. It's a very common mistake, and there's no undo.

Refresh the shop: **No orders yet.**

## Step 3: Restore the snapshot

Make a note of the time. You'll want to know how long this takes.

1. In **Aurora and RDS**, choose **Snapshots**, and select `{{ns}}-db-before`.
2. Choose **Actions**, then **Restore snapshot**.

You can't restore *into* the database you have. RDS always makes a new one beside it, so you get another long form. It doesn't copy the settings of the old database: three of its choices are wrong for you, and it needs a name.

3. **Deployment options:** **Single-AZ DB instance deployment**. The form starts on Multi-AZ, which is two databases.
4. **DB instance identifier:** `{{ns}}-db-restored`
5. **DB instance class:** **Burstable classes**, then **Instance type:** `db.t4g.micro`

<figure class="screenshot">
  <img
    src="/images/labs/07-07/restore-size.png"
    alt="Single-AZ DB instance deployment, Burstable classes and db.t4g.micro chosen."
  />
</figure>

<div class="callout break"><b>Don't skip those.</b> With the form's own choices, the new database costs about 37 cents an hour. With these, it's under 2.</div>

6. **Existing VPC security groups:** remove **default** and choose `{{ns}}-db-sg`. With the default one, the shop couldn't reach it. The VPC and subnet group should be right already, and **Public access** should say **No**.

<figure class="screenshot">
  <img
    src="/images/labs/07-07/restore-network.png"
    alt="Connectivity: the {{ns}}-db-subnets group, Public access set to No, and {{ns}}-db-sg as the only security group."
  />
</figure>

7. Leave the rest, and choose **Restore DB instance**.

It took eight minutes when we ran it. Refresh the shop while you wait.

## Step 4: Point the shop at it

When `{{ns}}-db-restored` says **Available**, refresh the shop again.

<div class="callout break"><b>Think about it first.</b> The data is back, and the shop still says <b>No orders yet</b>. What's wrong?</div>

There are two databases now, and the shop is still asking the old one. The new one has a new endpoint.

Where does the shop get the address? From the secret. So that's the only thing to change:

1. Choose `{{ns}}-db-restored`. Under **Connect using**, choose **Endpoints**, and copy the **Endpoint**.
2. In **Secrets Manager**, open `{{ns}}-shop-db`. Choose **Retrieve secret value**, then **Edit**.
3. Replace the value of `host` with the new endpoint, and choose **Save**.

The shop reads the secret again about once a minute. Wait, then refresh.

Coffee, tea and cake are back. You didn't log in to a server, change any code, or restart anything. The username and password still work, because they were in the snapshot too.

Order something. The shop is open again.

## Step 5: What did you lose?

The scone isn't there. It was ordered after the snapshot, so the snapshot never knew about it. On a real site, that's a customer who paid and has nothing to show for it.

People who look after databases ask two questions, and they ask them **before** anything goes wrong:

- **How much can we afford to lose?** A day of orders? Five minutes? It decides how often you back up. It's called the **recovery point objective**, or RPO.
- **How long can we be closed?** You just measured yours: from the mistake to the first order. It's called the **recovery time objective**, or RTO.

Could you have saved the scone? Yes, with the other kind of backup. Choose `{{ns}}-db`, then the **Maintenance & backups** tab:

<figure class="screenshot">
  <img
    src="/images/labs/07-07/latest-restore-time.png"
    alt="The Backup section: automated backups are kept for 1 day, and the latest restore time is a few minutes ago."
  />
</figure>

**Latest restore time** is usually about five minutes ago. **Actions**, then **Restore to point in time**, can make a new database from any second between your first backup and then. For this mistake, you'd choose the minute before you typed `DELETE`.

You don't need to run it. It's nearly the same form, and about the same wait. But on a real site, that's the one to reach for first.

<div class="callout why"><b>A backup you've never restored is only a hope.</b> The form had three wrong settings waiting for you. Better to meet them on a quiet afternoon than with customers on the phone. Many teams practise a restore every few months.</div>

## Step 6: Delete everything

Two databases are charged by the hour, so do this now.

1. In **Databases**, select `{{ns}}-db`. Choose **Actions**, then **Delete**.
2. **Untick** **Create final snapshot**, and **untick** **Retain automated backups**. Both start ticked, and AWS charges for storing them.
3. Tick the box to say you understand, type `delete me`, and choose **Delete**.

<figure class="screenshot">
  <img
    src="/images/labs/07-07/delete-database.png"
    alt="The delete dialog with Create final snapshot and Retain automated backups both unticked, and delete me typed in."
  />
</figure>

4. Do the same for `{{ns}}-db-restored`.
5. In **Snapshots**, select `{{ns}}-db-before`, then **Actions**, **Delete snapshot**. The ones you make yourself are never deleted for you.
6. In EC2, terminate `{{ns}}-shop`.
7. Delete the secret, in a normal CloudShell tab:

```bash
aws secretsmanager delete-secret --secret-id {{ns}}-shop-db --force-delete-without-recovery
```

The console would make you wait at least seven days, in case you change your mind. `--force-delete-without-recovery` does it now, and there's no way back.

8. Delete `{{ns}}-db-shell`, with **Actions**, **Delete**. It's free, but it holds a place in your subnet.

Deleting a database takes a few minutes. Refresh the list until both are gone, because you pay for them until then.

<div class="callout break"><b>On a real database, leave both boxes ticked.</b> A final snapshot is your last chance to get the data back. Here there's nothing to keep.</div>

What's left is free. In IAM, remove `read-shop-secret` from `{{ns}}-ssm-role`, because the secret it names is gone. The subnet group and `{{ns}}-db-sg` can stay.

## End of Phase 7

You no longer launch app servers yourself. You have:

- A **launch template**: the recipe.
- An **Auto Scaling group**: always at least one server in each zone, replaced when broken.
- A **scaling policy** you can add whenever you need it: more servers when it's busy, fewer when it's quiet, between limits you set.
- A home for data: files in S3, records in a private database, and nothing important on the servers.
- An app that finds its password without anyone writing it down, and a way back from a bad day.

That's all three tiers from Lab 4.1. Your site is still on plain HTTP, at an address nobody could remember. That's Phase 8.

## Summary

- More copies protect you from broken machines. Backups protect you from mistakes.
- A restore always makes a new database, with a new address. Something has to tell the app.
- Check the restore form's size, zones and security group: they don't come from the old database.
- Anything written after the backup is lost. Point-in-time restore gets you to within about five minutes.
- Practise the restore before you need it.
