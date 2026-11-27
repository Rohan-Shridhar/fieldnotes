
# Fieldnotes

A small learning platform for understanding the fundamentals of Artificial Intelligence.

Fieldnotes takes learners through three short lessons, followed by a five-question assessment. Learners who score at least 4 out of 5 can download a certificate of completion.

## Features

- Learner registration using name and email
- Three lessons covering AI fundamentals
- Five-question multiple-choice assessment
- Minimum passing score of 4/5
- Progress saved in browser local storage
- Option to retake the assessment
- Downloadable PDF certificate with a unique 12-character key
- Responsive layout

## Lessons

| Lesson | Topic |
|---|---|
| 01 | Introduction to Artificial Intelligence |
| 02 | Machine Learning and Generative AI |
| 03 | Applications and Responsible AI |

## Tech Stack

- HTML
- CSS
- JavaScript
- Node.js
- Vercel Serverless Functions
- pdf-lib

<img width="950" height="671" alt="image" src="https://github.com/user-attachments/assets/2a57a830-a5cd-4b60-bb3a-d7673d97e467" />


## Getting Started

### Prerequisites

- Node.js
- npm
- Vercel CLI

### Installation

Clone the repository:

```bash
git clone https://github.com/your-username/fieldnotes.git
cd fieldnotes
```

Install dependencies:

```bash
npm install
```

Start the local development server:

```bash
npx vercel dev
```

Open the local URL provided by Vercel in your browser.

## Project Structure

```text
fieldnotes/
├── api/
│   └── generate-certificate.js
├── images/
├── src/
│   └── certificate.js
├── index.html
├── styles.css
├── script.js
├── package.json
└── README.md
```

## Certificate

Certificates are generated as PDF files using `pdf-lib`. Each generated certificate includes the learner's name, completion date, assessment score and a unique 12-character key.

The application does not use a database. Learner details and progress are stored locally in the browser. Certificate keys are generated for identification but are not independently verifiable.

## Deployment

The project can be deployed on [Vercel](https://vercel.com/). The API function is used to generate and return the certificate PDF.

## License

[GNU General Public License v3.0](https://github.com/Rohan-Shridhar/fieldnotes/blob/main/LICENSE)


