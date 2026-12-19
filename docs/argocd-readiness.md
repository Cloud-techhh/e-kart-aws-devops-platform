# CloudCart GitOps readiness

Updated 20 December 2026. The private cluster runs the official non-HA installation of Argo CD v3.6.7. The existing AWS Free plan rejected t3.medium. The approved replacement is a single On-Demand c7i-flex.large with 20 GiB disk, desired/minimum 1 and maximum 2. Read the generated node group name from the dev Terraform output node_group_name. Future replacements use a temporary overlap to allow EKS to bring up the replacement before retiring the old worker. Single-replica services can still pause during pod eviction.

## Networking

One public NAT gateway in ap-south-1a uses one Elastic IP and the existing Internet Gateway. Both private subnets use the same default route to NAT. RDS shares those subnets and remains private. The S3 gateway route and private ECR API, ECR Docker, STS and EC2 endpoints remain in use. GitHub returned HTTP 200 from the replacement worker. Docker Hub, Quay, GHCR and public ECR responded with authentication challenges. The old nginx test workload was retired after the network checks.

The single NAT is a zonal dependency and can incur cross-AZ transfer costs. For production, consider one NAT per AZ with AZ-local private route tables, separate isolated database subnets and outbound filtering.

## Budget

The single worker and NAT Gateway are only part of the lab cost. Budget for the EKS control plane, worker storage, ALB, database, interface endpoints, IPv4 addresses and traffic. See [cost and availability tradeoffs](end-to-end-architecture.md#cost-and-availability-tradeoffs) before leaving a lab running.

## GitOps operations

The single worker has 29 pod slots. Metrics Server supplies CPU measurements to the backend HPA. See the [monitoring guide](end-to-end-architecture.md#monitoring-and-autoscaling) for the separate Helm deployment.

Argo CD reads the public repository anonymously. The bootstrap Application targets main and the kubernetes path. Its Kustomize allowlist includes the backend ConfigMap, Deployment, Service, Ingress and HPA. It excludes bootstrap files, Secrets, migration and seed Jobs, and test workloads. Removing a managed resource from Git can prune its live counterpart. Review changes to main carefully.

For a backend release, GitHub Actions publishes the SHA-tagged image and runs Trivy. After the gate passes, a bot updates the image field in Git. Argo CD reconciles the rolling update. The HPA controls replicas. Amplify deploys the frontend separately.

Use `kubectl -n argocd port-forward svc/argocd-server 8081:443` to access the UI at https://localhost:8081. Keep the server private. Check status with `kubectl -n argocd get application cloudcart`.
