variable "repository_names" {
  description = "Names of the private ECR repositories to manage."
  type        = set(string)
}
