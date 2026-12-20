# CloudCart backend monitoring

This guide records the validated lab setup. The installation commands require the locally maintained Helm chart and an active cluster. The chart is outside this documentation-only commit.

The standalone Helm release `cloudcart` runs in `monitoring`, outside the backend Argo CD path. It samples every 30 seconds. Prometheus uses the kubelet resource endpoint with service account authentication and CA verification. kube-state-metrics reads only pods and deployments in `default`. The dashboard tracks backend CPU, memory, restarts, desired and available replicas, and node CPU and memory. Allow two or more scrapes for CPU rates.

## Access

From a terminal connected to cloudcart-dev-eks run

```sh
kubectl -n monitoring port-forward --address 127.0.0.1 deployment/cc-grafana 3000:3000
```

Open [CloudCart Backend](http://127.0.0.1:3000/d/cloudcart-backend/cloudcart-backend) as admin. On macOS, copy the generated password directly to the clipboard from another terminal.

```sh
kubectl -n monitoring get secret cc-grafana-admin -o jsonpath='{.data.password}' | base64 -D | pbcopy
```

Clear the clipboard with `pbcopy < /dev/null` after signing in. Stop forwarding with Ctrl+C. Grafana listens on pod loopback with no Service. To inspect [Prometheus targets](http://127.0.0.1:9090/targets), use a separate temporary forward.

```sh
kubectl -n monitoring port-forward --address 127.0.0.1 deployment/cc-prometheus 9090:9090
```

## Install or update from the repository root

```sh
kubectl config current-context
helm lint ./monitoring
kubectl create namespace monitoring --dry-run=client -o yaml | kubectl apply -f -
# Only on first install, when cc-grafana-admin is absent
openssl rand -hex 24 | tr -d '\n' | kubectl -n monitoring create secret generic cc-grafana-admin --from-file=password=/dev/stdin
helm upgrade --install cloudcart ./monitoring --namespace monitoring --wait --timeout 4m
kubectl -n monitoring get pods,svc,pvc
```

Prometheus keeps up to six hours of history with a 256 MB retention target and a 768 MiB ephemeral volume for blocks, WAL and head data. Grafana uses a 128 MiB ephemeral volume. Pod replacement discards local history and dashboard edits. Change `backend.json` in the chart to persist dashboard updates. The release uses Recreate to avoid overlapping monitoring pods during upgrades.

## Capacity

On 20 December 2026 the single worker had 1,930m CPU, 3,142 MiB allocatable memory and 29 pod slots. Before installation it used 48m CPU and 1,553 MiB working memory with 14 pods. Existing requests were 450m and 268 MiB. The following kubelet samples are point-in-time values under light load.

| Pod | CPU / memory observed | Requests | Limits |
| --- | --- | --- | --- |
| Prometheus | 2m / 39 MiB | 100m / 192 MiB | 400m / 384 MiB |
| Grafana | 8m / 258 MiB | 75m / 160 MiB | 350m / 320 MiB |
| kube-state-metrics | 1m / 9 MiB | 20m / 32 MiB | 100m / 96 MiB |

After startup, the node used 48m CPU and 1,785 MiB working memory with 17 pods. No memory pressure or restarts were observed. Grafana used about 81% of its limit. Watch its working set and restarts before adding dashboards. Inspect current measurements without installing Metrics Server with

```sh
node=$(kubectl get nodes -o jsonpath='{.items[0].metadata.name}')
kubectl get --raw "/api/v1/nodes/$node/proxy/stats/summary" | jq '.pods[] | select(.podRef.namespace=="monitoring") | {pod:.podRef.name, millicores:(.cpu.usageNanoCores/1000000), MiB:(.memory.workingSetBytes/1048576)}'
```
