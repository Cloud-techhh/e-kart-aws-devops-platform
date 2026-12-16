locals {
  prefix = "${var.project_name}-${var.environment}"
}

resource "aws_db_subnet_group" "main" {
  name       = "${local.prefix}-db-subnet-group"
  subnet_ids = values(var.private_subnet_ids)
}

resource "aws_security_group" "rds" {
  name        = "${local.prefix}-rds-sg"
  description = "PostgreSQL from the EKS managed node security group"
  vpc_id      = var.vpc_id

  ingress {
    protocol        = "tcp"
    from_port       = 5432
    to_port         = 5432
    security_groups = [var.eks_node_security_group_id]
  }
}

resource "aws_db_instance" "main" {
  identifier                   = "${local.prefix}-postgres"
  engine                       = "postgres"
  engine_version               = "16"
  engine_lifecycle_support     = "open-source-rds-extended-support-disabled"
  instance_class               = "db.t4g.micro"
  allocated_storage            = 20
  max_allocated_storage        = 0
  storage_type                 = "gp3"
  storage_encrypted            = true
  db_name                      = var.db_name
  username                     = var.db_username
  password                     = var.db_password
  port                         = 5432
  db_subnet_group_name         = aws_db_subnet_group.main.name
  vpc_security_group_ids       = [aws_security_group.rds.id]
  publicly_accessible          = false
  multi_az                     = false
  backup_retention_period      = 1
  monitoring_interval          = 0
  performance_insights_enabled = false

  # Development only. Deletion does not produce a final snapshot.
  deletion_protection = false
  skip_final_snapshot = true
}
