# AWS Serverless Study Tracker

A cloud-based study tracker that helps users record, organize, and synchronize their study progress across multiple devices using a modern serverless AWS architecture.

The application demonstrates how AWS managed services can be combined to build a scalable, secure, and cost-effective web application without managing traditional servers.

---

# 🌐 Live Demo

https://d2se82bx6vmdsi.cloudfront.net

---

# 📸 Screenshots

## Dashboard

![Dashboard](images/dashboard.png)

## Analytics

![Analytics](images/analytics.png)

---

# ✨ Features

- Track study sessions
- Synchronize study progress across multiple devices
- Secure authentication with Amazon Cognito
- Serverless backend powered by AWS Lambda
- Cloud data storage using Amazon DynamoDB
- Fast global content delivery through Amazon CloudFront
- Daily and weekly study analytics
- Subject distribution charts
- Dark and Light mode

---

# 🏗 Architecture

```
                   Users
                      │
                      ▼
             Amazon CloudFront
                      │
                      ▼
          Amazon S3 Static Website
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
          Amazon Cognito
        (Authentication)
```

---

# ☁ AWS Services

| Service | Purpose |
|----------|---------|
| Amazon S3 | Hosts the frontend |
| Amazon CloudFront | Secure global content delivery |
| Amazon API Gateway | Exposes REST API endpoints |
| AWS Lambda | Executes backend logic |
| Amazon DynamoDB | Stores synchronized study data |
| Amazon Cognito | Handles user authentication |
| Terraform | Provisions cloud infrastructure |
| AWS CLI | Deployment and management |

---

# 💻 Technologies

### Frontend

- HTML5
- CSS3
- JavaScript

### Cloud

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

# 📁 Project Structure

```
aws-serverless-study-tracker/

├── frontend/
├── infra/
├── lambda/
├── images/
├── DEPLOY.md
└── README.md
```

---

# 🚀 Deployment

Infrastructure is provisioned using Terraform.

```bash
terraform init
terraform plan
terraform apply
```

The frontend is hosted on Amazon S3 and distributed globally through Amazon CloudFront.

---

# 📚 What I Learned

This project provided practical experience with:

- Deploying a complete serverless application on AWS
- Hosting static websites with Amazon S3
- Configuring Amazon CloudFront
- Building REST APIs with API Gateway
- Developing backend services using AWS Lambda
- Implementing authentication with Amazon Cognito
- Storing application data in Amazon DynamoDB
- Managing cloud infrastructure using Terraform
- Using Git and GitHub for version control
- Troubleshooting real-world cloud deployment issues

---

# 🔮 Future Improvements

- Custom domain name
- AWS Certificate Manager (ACM)
- CI/CD with GitHub Actions
- CloudWatch monitoring
- Terraform modules
- Mobile application
- Enhanced analytics dashboard
- Offline support

---

# 👨‍💻 Author

**Moloko**

Aspiring Cloud Engineer

GitHub: https://github.com/Moloko00
