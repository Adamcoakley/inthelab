---
phase: 10
order: 4
title: Keep it in Git
type: lab
time: ~45 min
cost: Free
costNote: "Nothing runs in AWS. You need a free GitHub account."
buildsOn: Lab 10.3
summary: Your templates describe everything you built, and they're two loose files on one computer. Give them a history you can go back through, keep keys out of it, and put a private copy on GitHub.
docs:
  - title: "Git documentation: git revert"
    url: https://git-scm.com/docs/git-revert
  - title: "Setting your commit email address"
    url: https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address
  - title: "Adding a new SSH key to your GitHub account"
    url: https://docs.github.com/en/authentication/connecting-to-github-with-ssh/adding-a-new-ssh-key-to-your-github-account
  - title: "Removing sensitive data from a repository"
    url: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository
draft: false
questions:
  - q: "You pushed a file with an AWS access key in it, noticed a minute later, and pushed a commit that deletes the file. Is the key safe?"
    options:
      - "Yes, the file is gone"
      - "No, it's still in the history"
      - "Yes, if you were quick"
      - "Only if the file had a different name"
    correct: 1
    hint: "What did git show give you, after the file was deleted?"
    explain: "Every version is kept, including the one with the key. Treat it as stolen: switch the key off in IAM first, then make a new one. Tidying up the history comes second."

  - q: "Yesterday's commit broke the template, and you've already pushed it. What's the best way to undo it?"
    options:
      - "Delete the repository and start again"
      - "git revert that commit"
      - "Edit the file on GitHub until it looks right"
      - "Ask everyone to ignore it"
    correct: 1
    hint: "Which one leaves a record of what happened?"
    explain: "A revert is a new commit that does the opposite of the old one. The template is right again, and the history still shows what was tried, who tried it, and that it was undone."

  - q: "You change <code>app.yaml</code>, commit it and push it. What happens to the running stack?"
    options:
      - "It updates straight away"
      - "Nothing, until someone updates the stack"
      - "It's deleted and built again"
      - "It shows as drifted"
    correct: 1
    hint: "What did you have to do in Lab 10.3 to change the stack?"
    explain: "Git keeps the file. CloudFormation only acts when it's given one. Many teams add a pipeline that updates the stack when a change is pushed, but that's something they built."
---

**What you'll do:** Keep every version of your templates, undo a change, and find out why a deleted secret isn't gone.

---

## Which one is the real one?

You have two templates that can rebuild your network and your app. Right now they're files in a folder. If your laptop dies, they go with it.

There's a quieter problem too. In Lab 10.3 you changed one line, thought better of it, and changed it back by hand. Imagine doing that for a year, with three other people. Someone asks "why is this set to 3, and who changed it?" Nobody knows. Someone else has a file called `app-final-v2.yaml`.

**Git** fixes both. It's a program that keeps every version of your files, with who changed what, when, and why. A folder that Git looks after is a **repository**, or **repo**. Each saved version is a **commit**.

**GitHub** is a website that stores a copy of your repo. Git works without it.

<div class="diagram">
  <img
    src="/images/labs/10-04/versions.svg"
    alt="Your folder holds the templates. A commit saves a version in the repository, which keeps every one. A push copies the versions to a private repository on GitHub. The .gitignore file keeps a key file out."
    style="width:100%;height:auto;display:block;margin:0;border:0;border-radius:0;box-shadow:none;position:relative;z-index:1;"
  />
  <div class="dcap">commit saves a version; push sends your versions somewhere safe</div>
</div>

## Step 1: Get Git

<div class="os-switch">
<div class="os-tabs"><button type="button" data-os-pick="mac">macOS / Linux</button><button type="button" data-os-pick="windows">Windows</button></div>
<div class="os-panel" data-os="mac">

In a terminal, check whether you have it already:

```bash
git --version
```

If you don't, a Mac offers to install it: say yes. On Linux, install it the way you install anything else, such as `sudo apt install git`.

</div>
<div class="os-panel" data-os="windows">

In PowerShell:

```powershell
winget install --id Git.Git -e --source winget
```

Then open the Start menu, type `Git Bash`, and press <kbd>Enter</kbd>. It's a terminal that comes with Git, and it understands the same commands as Linux. Use it for the rest of this lab.

</div>
</div>

## Step 2: Say who you are

Every commit has a name and an email address on it, and anyone who can see the repo can read them. So don't use your real address. GitHub gives you one that hides it.

1. Create a free account at [github.com](https://github.com), if you don't have one. Turn on two-factor authentication while you're there, for the same reason as in Lab 1.1.
2. Choose your picture at the top right, then **Settings**, then **Emails**.
3. Tick **Keep my email addresses private**. The page shows you an address that ends in `@users.noreply.github.com`. Copy it.

Tell Git. Use your own name and that address:

```bash
git config --global user.name "Your Name"
git config --global user.email "12345678+you@users.noreply.github.com"
git config --global init.defaultBranch main
```

The last line names the main line of your history `main`, the way GitHub does.

## Step 3: Start a repo, and look before you save

Make a folder and put your templates in it. If you changed yours and want to keep the changes, copy them in instead of downloading:

```bash
mkdir -p ~/{{ns}}-templates
cd ~/{{ns}}-templates
curl -fsSO https://inthelab.ie/files/network.yaml
curl -fsSO https://inthelab.ie/files/app.yaml
```

Now add something that shouldn't be there. People keep keys next to the things they open, so make a pretend one:

```bash
echo "pretend this is a private key" > fake-key.pem
```

Turn the folder into a repo, and ask Git what it sees:

```bash
git init
git status
```

<div class="callout break"><b>Predict:</b> which files will Git offer to keep?</div>

```text
Untracked files:
  (use "git add <file>..." to include in what will be committed)
	app.yaml
	fake-key.pem
	network.yaml
```

All of them. Git doesn't know that one is a secret. The usual next command is `git add .`, which means "everything here", and that's how keys end up on the internet.

A file called `.gitignore` tells Git what to leave alone:

```bash
printf '*.pem\n*.key\n.env\n' > .gitignore
git status
```

- `*.pem` and `*.key` are any file that ends that way: your server's key from Lab 3.1, and the certificate key from Lab 8.2.
- `.env` is a file where many apps keep their passwords.

```text
Untracked files:
  (use "git add <file>..." to include in what will be committed)
	.gitignore
	app.yaml
	network.yaml
```

The key is still in the folder. Git just won't pick it up. **Make this file first, in every repo, before anything else goes in.**

## Step 4: Save the first version

```bash
git add .
git commit -m "Add the network and app templates"
```

- `git add` chooses what goes into the next version.
- `git commit` saves it. `-m` is a message, so that you know later what it was for.

```text
 3 files changed, 205 insertions(+)
 create mode 100644 .gitignore
 create mode 100644 app.yaml
 create mode 100644 network.yaml
```

Three files, and no key. (Your numbers may be different. On Windows, a warning about `LF` and `CRLF` is about how lines end. It's harmless.)

## Step 5: Change something

A sale is coming, and you want three servers. Open `app.yaml` in your editor. Under `Servers`, change `Default: 2` to `Default: 3`, and save it.

Before you save a version, look at what you changed:

```bash
git diff
```

```text
   Servers:
     Type: Number
-    Default: 2
+    Default: 3
     MinValue: 0
```

A line that starts with `-` was taken out. A line that starts with `+` was put in. If anything else is on the list, you've found a mistake before it went anywhere. (If you get stuck on a page that ends in `:`, press <kbd>q</kbd>.)

Save it, with a message that says **why**. The diff already says what:

```bash
git commit -am "Three servers for the summer sale"
git log --oneline
```

`-a` adds every changed file that Git already knows about.

```text
2a63540 Three servers for the summer sale
894d7b7 Add the network and app templates
```

The letters and numbers are each version's ID. Yours will be different. Now "why is this 3?" has an answer:

```bash
git log -p app.yaml
```

That's every change ever made to the file, with the name, the date and the reason.

## Step 6: Undo it

The sale is over. You could edit the file back. Git can do it for you, and keep a note of it:

```bash
git revert HEAD --no-edit
git log --oneline
```

- `HEAD` is the latest commit.
- `--no-edit` keeps the message Git writes for you.

```text
457c57e Revert "Three servers for the summer sale"
2a63540 Three servers for the summer sale
894d7b7 Add the network and app templates
```

Look in `app.yaml`: it says `2` again. The old version wasn't rubbed out. You have a third commit that does the opposite of the second.

<div class="callout why"><b>Git keeps files, not servers.</b> Nothing in AWS moved while you did this. To change the stack, you'd still give CloudFormation the new file and read the change set, as in Lab 10.3. Many teams have a pipeline that does that whenever someone pushes. That's called <b>CI/CD</b>.</div>

## Step 7: Delete a secret, then find it

`.gitignore` only knows the names you gave it. Suppose you paste a password into a text file. Try it in a spare copy, so your real repo stays clean:

```bash
cd ~
git clone {{ns}}-templates leak-test
cd leak-test
echo "not a real password" > notes.txt
git add . && git commit -m "Add my notes"
```

You notice straight away, so you delete it:

```bash
git rm notes.txt
git commit -m "Remove the password"
ls
```

It isn't in the folder any more. <b>Predict:</b> is it gone?

```bash
git show HEAD~1:notes.txt
```

```text
not a real password
```

`HEAD~1` is one version back. Keeping every version is Git's whole job, and it did it. If you'd pushed this, everyone with access to the repo would have the password. If the repo was public, so would the programs that search GitHub for keys all day.

<div class="callout break"><b>If you ever push a real key or password, change it first.</b> Switch the old one off where it was made: in IAM, for an AWS key. Then it doesn't matter who has it. Deleting the file, or even the repo, doesn't get it back from anyone who already copied it.</div>

Throw the copy away:

```bash
cd ~
rm -rf leak-test
```

`rm -rf` deletes a folder and everything in it, without asking. Check the name before you press <kbd>Enter</kbd>.

## Step 8: Put a copy on GitHub

GitHub needs to know it's you. You've done this before: in Phase 3, your server had a public key, and you had the private one that matched. This time GitHub gets the public key.

1. Make a pair of keys:

```bash
ssh-keygen -t ed25519 -C "my laptop"
```

Press <kbd>Enter</kbd> to accept the file name. It then asks for a passphrase, which protects the key if someone gets hold of your laptop. If it says the file **already exists**, answer `n`: you have a key, so use that one.

2. Show the **public** half, the one that ends in `.pub`, and copy all of it:

```bash
cat ~/.ssh/id_ed25519.pub
```

3. On GitHub, open **Settings**, then **SSH and GPG keys**, then **New SSH key**. Give it a title, paste the key, and choose **Add SSH key**.
4. Test it:

```bash
ssh -T git@github.com
```

The first time, it asks whether you trust the server. Compare the fingerprint with `SHA256:+DiY3wvvV6TuJJhbpZisF/zLDA0zPMSvHdkr4UvCOqU`, which [GitHub publishes](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/githubs-ssh-key-fingerprints), then type `yes`.

```text
Hi you! You've successfully authenticated, but GitHub does not provide shell access.
```

5. On GitHub, choose **+** at the top right, then **New repository**. Name it `{{ns}}-templates` and make it **private**. Don't add a README, a `.gitignore` or a licence: your repo has what it needs. Choose **Create repository**.
6. Connect the two, and push. Use your own GitHub username:

```bash
cd ~/{{ns}}-templates
git remote add origin git@github.com:YOUR-USERNAME/{{ns}}-templates.git
git push -u origin main
```

- `remote add` saves GitHub's address under the name `origin`.
- `push` sends your commits there. `-u` remembers where, so next time it's only `git push`.

Refresh the page on GitHub. Your templates are there. Open `app.yaml` and choose **History**: all the versions came too. The fake key didn't.

<div class="callout why"><b>Private first.</b> You might want to show this to an employer one day, and that's a good idea. Before you make it public, read it as a stranger would, history and all. Look for account IDs, email addresses, keys and passwords.</div>

## Keep or delete

Keep the repo. It's free, and it's the start of your write-up in Phase 11. From now on, when you change a template, it's three commands:

```bash
git diff
git commit -am "Say why"
git push
```

You can delete `fake-key.pem`.

## Summary

- A **commit** is a saved version, with a name, a date and a reason.
- `git diff` before you commit. It's the change set for your files.
- `git revert` undoes a change by adding a new one, so the history stays true.
- Write `.gitignore` first. Git remembers everything, including what you delete.
- If a key gets out, switch it off first. Then tidy up.
