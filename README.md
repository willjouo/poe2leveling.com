# poe2leveling.com

A "motherfucking website" for a lightweight leveling guide for Path of Exile 2.

## Deployment

Tag as `v*`. Then:

```
services:
  poe2leveling:
    container_name: poe2leveling.com
    image: ghcr.io/willjouo/poe2leveling.com:1.1.2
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
      - "traefik.http.routers.poe2.middlewares=poe2-www-redirect,poe2-compress"
      # gzip/brotli compression
      - "traefik.http.middlewares.poe2-compress.compress=true"
      # www.poe2leveling.com -> poe2leveling.com
      - "traefik.http.middlewares.poe2-www-redirect.redirectregex.regex=^https?://www\\.poe2leveling\\.com/(.*)"
      - "traefik.http.middlewares.poe2-www-redirect.redirectregex.replacement=https://poe2leveling.com/$${1}"
      - "traefik.http.middlewares.poe2-www-redirect.redirectregex.permanent=true"
    networks:
      - traefik

networks:
  traefik:
    external: true
```

## License

- **Source code**: [MIT](LICENSE).
- **Guide content** (`src/server/content/*.yml`): [CC BY-NC-SA 4.0](src/server/content/LICENSE). You can share and adapt it for non-commercial purposes, as long as you credit poe2leveling.com and share your changes under the same license.
- **Not covered by these licenses**: Path of Exile artwork, names and other game assets are the property of [Grinding Gear Games](https://www.grindinggear.com/). The Alegreya and Alegreya SC fonts are by [the Alegreya Project Authors](https://github.com/huertatipografica/Alegreya), under the [SIL Open Font License](src/server/assets/public/assets/Alegreya-OFL.txt).

poe2leveling.com is a fan-made site, not affiliated with or endorsed by Grinding Gear Games.
