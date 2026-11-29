# poe2leveling.com

## Deployment

Tag as `v*`. Then:

```
services:
  poe2leveling:
    container_name: poe2leveling
    image: ghcr.io/willjouo/poe2campaignguide:1.1.2
    restart: unless-stopped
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

## TODO

- pub / analytics
- mobile font size : redimensionner bouton menu

Promo:

- Reddit
- Contacter https://grinding.zone/
- https://www.poe2wiki.net/wiki/List_of_Path_of_Exile_2_community_websites
- Les forums de PoE 2 ?
- Discord ? Voir channel promo si y a ?
- Contacter des YTers de taille moyenne ? "je te regarde mdr, j'ai fait ça"
- Moyens "détournés"
  - Short/TikTok en mode "level is hard", mettre 2/3 astuces ET BAM MON SITE
  - Poser un guide sur un truc du jeu et BAM MON SITE EN MODE SPA VRAIMENT MOI VOUS SAVEZ MDR
