variable "aws_region" {
  description = "AWS region to deploy the sync backend into"
  type        = string
  default     = "af-south-1"
}

variable "project_name" {
  description = "Prefix used for naming all resources"
  type        = string
  default     = "study-tracker"
}
