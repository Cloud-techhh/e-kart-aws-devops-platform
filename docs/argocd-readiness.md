# CloudCart GitOps readiness

Task 16B, 17 December 2026. The private cluster runs the official non-HA installation of Argo CD v3.6.7. The existing AWS Free plan rejected t3.medium. The approved replacement is a single On-Demand c7i-flex.large with 20 GiB disk, desired/minimum 1 and maximum 2. Read the generated node group name from the dev Terraform output node_group_name. Future replacements use a temporary overlap to allow EKS to bring up the replacement before retiring the old worker. Single-replica services can still pause during pod eviction.

## Networking

One public NAT gateway in ap-south-1a uses one Elastic IP and the existing Internet Gateway. Both private subnets use the same default route to NAT. RDS shares those subnets and remains private. The S3 gateway route and private ECR API, ECR Docker, STS and EC2 endpoints remain in use. GitHub returned HTTP 200 from the replacement worker. Docker Hub, Quay, GHCR and public ECR responded with authentication challenges. The old nginx test workload was retired after the network checks.

The single NAT is a zonal dependency and can incur cross-AZ transfer costs. For production, consider one NAT per AZ with AZ-local private route tables, separate isolated database subnets and outbound filtering.

## Budget

Mumbai list prices at the time of review, before credits. One c7i-flex.large costs $0.08479/hour. One zonal NAT costs $0.056/hour plus $0.056/GB processed. The public IPv4 address adds $0.005/hour. At 730 hours, these three items total about $106.43, approximately $90.07 more than the prior t3.small alone. This excludes EKS, EBS, RDS, VPC endpoints, data transfer and tax. Plan a reviewed teardown of the development stack during extended breaks, including database backups before any destructive operation.

## GitOps operations

The single worker has 29 pod slots. After installation, 13 pods were running with no memory or disk pressure. Metrics Server was unavailable.

Argo CD reads the public repository anonymously. The bootstrap Application targets main and the kubernetes path. Its Kustomize allowlist includes the backend ConfigMap, both Deployments and both Services. It excludes bootstrap files, Secrets, migration and seed Jobs, and test workloads. Removing a managed resource from Git can prune its live counterpart. Review changes to main carefully.

For normal releases, update the versioned image in Git and push the reviewed change. The existing CI workflows only publish images. They do not change manifests or need cluster access.

Use `kubectl -n argocd port-forward svc/argocd-server 8081:443` to access the UI at https://localhost:8081. Keep the server private. Check status with `kubectl -n argocd get application cloudcart`.
