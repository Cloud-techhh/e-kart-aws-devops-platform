module "vpc" {
  source   = "../../modules/vpc"
  name     = "cloud-project-dev"
  vpc_cidr = var.vpc_cidr
  subnets  = var.subnets
}

module "ecr" {
  source                 = "../../modules/ecr"
  repository_names       = ["cloudcart-frontend", "cloudcart-backend"]
  immutable_repositories = ["cloudcart-backend"]
}

output "ecr_repository_urls" {
  value = module.ecr.repository_urls
}

module "iam" {
  source      = "../../modules/iam"
  name_prefix = "cloudcart-dev"
}

output "eks_cluster_role_arn" {
  value = module.iam.eks_cluster_role_arn
}

output "eks_node_role_arn" {
  value = module.iam.eks_node_role_arn
}

module "eks" {
  source               = "../../modules/eks"
  project_name         = "cloudcart"
  environment          = "dev"
  cluster_name         = "cloudcart-dev-eks"
  private_subnet_ids   = module.vpc.private_subnet_ids
  eks_cluster_role_arn = module.iam.eks_cluster_role_arn
  eks_node_role_arn    = module.iam.eks_node_role_arn

  enable_node_group = module.vpc_endpoints.endpoints_ready
  instance_types    = ["t3.small"]
  desired_size      = 1
  min_size          = 1
  max_size          = 2
}

output "cluster_name" {
  value = module.eks.cluster_name
}

output "cluster_endpoint" {
  value = module.eks.cluster_endpoint
}

output "cluster_certificate_authority_data" {
  value = module.eks.cluster_certificate_authority_data
}

output "node_group_name" {
  value = module.eks.node_group_name
}

module "vpc_endpoints" {
  source                   = "../../modules/vpc-endpoints"
  name_prefix              = "cloudcart-dev"
  region                   = var.aws_region
  vpc_id                   = module.vpc.vpc_id
  worker_security_group_id = module.eks.cluster_security_group_id
  private_subnet_ids       = module.vpc.private_subnet_ids
  private_route_table_id   = module.vpc.private_route_table_id
}

output "ecr_api_endpoint_id" {
  value = module.vpc_endpoints.ecr_api_endpoint_id
}

output "ecr_dkr_endpoint_id" {
  value = module.vpc_endpoints.ecr_dkr_endpoint_id
}

output "s3_endpoint_id" {
  value = module.vpc_endpoints.s3_endpoint_id
}

output "sts_endpoint_id" {
  value = module.vpc_endpoints.sts_endpoint_id
}

output "ec2_endpoint_id" {
  value = module.vpc_endpoints.ec2_endpoint_id
}

module "rds" {
  source                     = "../../modules/rds"
  project_name               = "cloudcart"
  environment                = "dev"
  vpc_id                     = module.vpc.vpc_id
  private_subnet_ids         = module.vpc.private_subnet_ids
  eks_node_security_group_id = module.eks.cluster_security_group_id
  db_name                    = "ecommerce_db"
  db_username                = var.db_username
  db_password                = var.db_password
}

output "rds_endpoint" {
  value = module.rds.rds_endpoint
}

output "rds_address" {
  value = module.rds.rds_address
}

output "rds_port" {
  value = module.rds.rds_port
}

output "rds_database_name" {
  value = module.rds.rds_database_name
}

module "github_oidc" {
  source               = "../../modules/github-oidc"
  github_owner         = "Cloud-techhh"
  github_owner_id      = 342592671
  github_repository    = "e-kart-aws-devops-platform"
  github_repository_id = 1499687738
  github_branch        = "main"
  ecr_repository_arns = [
    module.ecr.repository_arns["cloudcart-backend"],
    module.ecr.repository_arns["cloudcart-frontend"]
  ]
}

output "github_actions_role_arn" {
  value = module.github_oidc.github_actions_role_arn
}
