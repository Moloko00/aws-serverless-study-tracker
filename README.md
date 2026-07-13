# AWS Serverless Study Tracker

A cloud-based study tracker that helps users record and synchronize their study progress across multiple devices using a serverless AWS architecture.

The application is hosted on AWS and uses managed serverless services to provide authentication, data synchronization, and secure content delivery.

---

## Live Demo

🌐 https://d2se82bx6vmdsi.cloudfront.net

---

# Preview



## 📸 Screenshots

### Dashboard

![Dashboard](images/dashboard.png)

### Analytics

![Analytics](images/analytics.png)

---

# Features

- 📚 Track study sessions
- ☁️ Synchronize study data across multiple devices
- 🔐 Secure user authentication with Amazon Cognito
- ⚡ Serverless backend using AWS Lambda
- 💾 Persistent cloud storage with DynamoDB
- 🌍 Fast global content delivery using Amazon CloudFront
- 📱 Responsive interface

---

# Architecture

```
                    Users
                      │
                      ▼
             Amazon CloudFront
                      │
                      ▼
         Amazon S3 (Static Frontend)
                      │
                      ▼
           Amazon API Gateway
                      │
                      ▼
               AWS Lambda
                      │
                      ▼
            Amazon DynamoDB
                      │
                      ▼
          Amazon Cognito (Authentication)
```

---

# Technologies

### Frontend

- HTML5
- CSS3
- JavaScript

### AWS

- Amazon S3
- Amazon CloudFront
- Amazon API Gateway
- AWS Lambda
- Amazon DynamoDB
- Amazon Cognito

### Infrastructure

- Terraform
- AWS CLI

### Development

- Git
- GitHub

---

# Project Structure

```
aws-serverless-study-tracker/

│
├── frontend/
│   ├── index.html
│   ├── script.js
│   └── styles.css
│
├── lambda/
│   └── index.mjs
│
├── infra/
│   ├── main.tf
│   ├── variables.tf
│   └── .terraform.lock.hcl
│
├── DEPLOY.md
└── README.md
```

---

# AWS Services Used

| Service | Purpose |
|----------|---------|
| Amazon S3 | Hosts the static frontend |
| Amazon CloudFront | Secure HTTPS delivery and global content caching |
| Amazon API Gateway | Exposes REST endpoints |
| AWS Lambda | Executes backend logic |
| Amazon DynamoDB | Stores synchronized study data |
| Amazon Cognito | User authentication |
| Terraform | Infrastructure as Code |
| AWS CLI | Deployment and configuration |

---

# Deployment

The infrastructure is deployed using Terraform.

```bash
terraform init
terraform plan
terraform apply
```

The frontend is hosted on Amazon S3 and delivered securely through Amazon CloudFront.

---

# Development Approach

This project was developed using **AI-assisted software development**.

AI assisted with generating portions of the frontend and Terraform infrastructure. I was responsible for:

- defining the project requirements
- configuring AWS resources
- deploying the infrastructure
- debugging deployment issues
- configuring CloudFront, S3, Cognito, API Gateway, Lambda, and DynamoDB
- validating the application
- maintaining the project

This repository also serves as my long-term learning project as I continue improving my understanding of AWS, Terraform, and Infrastructure as Code.

---

# What I Learned

Through this project I gained practical experience with:

- Deploying serverless applications on AWS
- Hosting static websites using Amazon S3
- Delivering content through Amazon CloudFront
- Infrastructure as Code using Terraform
- User authentication with Amazon Cognito
- Building APIs using API Gateway and Lambda
- Cloud-based data storage with DynamoDB
- Version control using Git and GitHub
- Debugging real AWS deployment issues

---

# Future Improvements

- Custom domain
- AWS Certificate Manager
- CI/CD with GitHub Actions
- CloudWatch monitoring
- Terraform modules
- Automated testing
- Mobile application
- Analytics dashboard
- Infrastructure refactoring

---

# Repository

This project is actively maintained and will continue evolving as I improve my cloud engineering skills.

Contributions, suggestions, and feedback are welcome.

---

# Author

**Moloko**

Aspiring Cloud Engineer

GitHub: https://github.com/Moloko00
