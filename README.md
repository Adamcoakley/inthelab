# inthelab

Hands-on AWS training where you learn by building things, breaking them and working out why.

This site introduces AWS concepts through practical labs where problems appear naturally. Learners see something fail, understand *why* it failed, and then use the appropriate AWS service or configuration to fix it.

The course starts with cloud and networking fundamentals and gradually builds toward a resilient, production-shaped AWS architecture.

**Live site:** [inthelab.ie](https://inthelab.ie) (not live yet)

## Tech stack

- **[Astro](https://astro.build)**: static site framework
- **Markdown + frontmatter**: lab content and quiz data
- **CSS**: custom styling with light and dark themes
- **Vanilla JavaScript**: quizzes, theme switching, learner personalisation, progress, reference filter
- **AWS**: S3, CloudFront, WAF and Route 53, built with CloudFormation (`cloudformation/`)
- **AWS CodePipeline**: scans, builds and deploys `main` (CodeBuild, Amazon Inspector)
- **GitHub Actions**: checks every pull request before it's merged

The site is fully static with no backend or database. Learner-specific settings are stored locally in the browser.

## Running locally

You'll need **Node.js 22.12 or newer** (Astro 7's minimum).

Clone the repository and install the dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Then open the local address shown in the terminal, usually:

```text
http://localhost:4321
```

To create a production build:

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

To run the checks that every pull request has to pass:

```bash
npm test
npm run build
npm run check
```
