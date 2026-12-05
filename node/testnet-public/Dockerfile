# Public Pallas testnet node (chain 382910). The geth binary is cross-compiled
# from node/client (CGO_ENABLED=0 GOOS=linux) and copied in by deploy.sh.
FROM alpine:3.20
COPY geth-linux-amd64 /usr/local/bin/geth
COPY testnet.json /genesis.json
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /usr/local/bin/geth /entrypoint.sh
EXPOSE 8545 30303 30303/udp
ENTRYPOINT ["/entrypoint.sh"]
