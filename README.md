# poe2leveling.com

## Deployment

Tag as `v*`. Then:

```
services:
  poe2leveling:
    container_name: poe2leveling
    image: ghcr.io/willjouo/poe2campaignguide:1.1.2
    restart: unless-stopped
    environment:
      - SITE_URL=https://poe2leveling.com
      - PORT=3000
      - MATOMO_URL=https://example.com/matomo.php
      - MATOMO_SITE_ID=1
      - MATOMO_TOKEN=
      - LOG_LEVEL=info
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.poe2.rule=Host(`poe2leveling.com`)||Host(`www.poe2leveling.com`)"
      - "traefik.http.routers.poe2.entrypoints=websecure"
      - "traefik.http.routers.poe2.tls=true"
      - "traefik.http.routers.poe2.tls.certresolver=letsencrypt"
      - "traefik.http.services.poe2.loadbalancer.server.port=3000"
    networks:
      - traefik

networks:
  traefik:
    external: true
```
