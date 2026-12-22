# Mettre la boutique en ligne sur Cloudflare

La boutique comprend :

- le site (anglais et arabe, thème clair et sombre) ;
- le panier et la commande avec **paiement à la livraison** ;
- l'administration sur `/admin` : commandes, produits et photos, frais de livraison par ville, abonnés à la newsletter.

Cloudflare héberge le tout : un **Worker** (le site et son API), une base **D1** (produits, commandes) et un espace **R2** (les photos envoyées depuis l'administration).

## Avant de commencer

- Un compte Cloudflare : <https://dash.cloudflare.com/sign-up>.
- **Une carte bancaire** à enregistrer dans ce compte : Cloudflare la demande pour activer R2 et Zero Trust (la connexion à l'administration). Les deux ont une offre gratuite, et rien n'est débité tant que vous restez dans ses limites.
- Le code sur la branche `main` du dépôt GitHub (fusionnez d'abord la branche de travail).

## 1. Préparer Cloudflare

1. **R2** : dans le tableau de bord, ouvrez *Storage & databases › R2* et activez-le. Il n'y a rien à créer.
2. *(Conseillé)* **Base de données en Europe**, plus proche de la Libye : *Storage & databases › D1 › Create database*, nom exact `atelier-vera`, emplacement *Western Europe*. Sans cette étape, la base est créée automatiquement au premier déploiement.

## 2. Déployer depuis GitHub

1. *Workers & Pages › Create application › GitHub*, puis choisissez `walidhamrit-blip/fashion-2`.
2. Réglages :

   | Champ | Valeur |
   |---|---|
   | Project name | `atelier-vera` (exactement) |
   | Build command | `npm run build` |
   | Deploy command | `npm run release` |

3. Cliquez sur **Save and Deploy**.
4. **La première compilation échouera probablement sur la base de données** : le jeton que Cloudflare crée pour la compilation n'a pas accès à D1. Son nom est affiché dans *Settings › Build › API token* du Worker. Ouvrez *My Profile › API Tokens*, modifiez ce jeton, ajoutez la permission **Account › D1 › Edit**, enregistrez, puis relancez la compilation (*Retry build*).

Le site est alors en ligne sur `https://atelier-vera.VOTRE-SOUS-DOMAINE.workers.dev`. Ensuite, chaque mise à jour de `main` sur GitHub est publiée automatiquement.

### Variante : depuis votre ordinateur

Avec [Node.js](https://nodejs.org) 22.19 ou plus récent :

```bash
git clone https://github.com/walidhamrit-blip/fashion-2.git
cd fashion-2
npm ci
npx wrangler login
npm run deploy
```

## 3. Protéger l'administration (obligatoire)

Tant que cette étape n'est pas faite, `/admin` reste fermé à tout le monde.

1. Ouvrez **Zero Trust** et suivez la mise en route (un nom d'équipe et l'offre *Free*).
2. *Access controls › Applications › Create new application › Self-hosted and private*.
3. Ajoutez **deux** *public hostnames* avec l'adresse de votre site :
   - `atelier-vera.VOTRE-SOUS-DOMAINE.workers.dev`, chemin `admin` ;
   - `atelier-vera.VOTRE-SOUS-DOMAINE.workers.dev`, chemin `api/admin`.

   N'utilisez pas le bouton *Protect this Worker* : il fermerait aussi la boutique aux clients.
4. Règle d'accès : action **Allow**, *Include › Emails* = votre adresse e-mail. Méthode de connexion : *One-time PIN* (un code reçu par e-mail). Créez l'application.
5. Copiez son **AUD tag** (*Additional settings*) et votre **domaine d'équipe**, de la forme `https://NOM.cloudflareaccess.com` (*Zero Trust › Settings*).
6. *Workers & Pages › atelier-vera › Settings › Variables and Secrets › Add*, type **Secret** :
   - `TEAM_DOMAIN` = `https://NOM.cloudflareaccess.com`
   - `POLICY_AUD` = l'AUD tag

   Puis **Deploy**.

Ouvrez `/admin` : Cloudflare vous envoie un code par e-mail, puis l'administration s'affiche.

## 4. Avant d'annoncer la boutique

- [ ] Remplacer les **produits de démonstration** (noms, prix, photos), onglet *Products*.
- [ ] Corriger les **frais de livraison par ville**, onglet *Delivery* : les montants fournis (de 5 à 15 $) sont des **exemples**.
- [ ] Au même endroit, ajuster ou vider le seuil de **livraison gratuite** (1 000 $).
- [ ] Passer une commande d'essai, puis la mettre en *Cancelled*.

Les nouvelles commandes n'envoient **pas de notification** : consultez l'onglet *Orders* chaque jour.

## Nom de domaine personnalisé (facultatif)

*Workers & Pages › atelier-vera › Settings › Domains & Routes › Add › Custom domain*. Ajoutez ensuite les chemins `admin` et `api/admin` de ce domaine à la même application Access, sinon l'administration y restera fermée.

## En cas de problème

| Ce que vous voyez | Solution |
|---|---|
| `must match the name of your Worker` | Le projet doit s'appeler `atelier-vera`. |
| Erreur d'authentification ou de permission sur D1 | Ajoutez *D1 › Edit* au jeton de compilation (étape 2.4). |
| « Cloudflare Access is not configured » | Les secrets `TEAM_DOMAIN` et `POLICY_AUD` manquent (étape 3.6). |
| « You are not signed in » malgré la connexion | Vérifiez ces deux valeurs et les deux chemins `admin` et `api/admin`. |

## Tester sur votre ordinateur

```bash
npm ci
cp .dev.vars.example .dev.vars   # ouvre /admin sans connexion, en local seulement
npm run db:local
npm run preview                  # http://localhost:8787
```

Pour développer avec rechargement instantané : `npm run build` une première fois, puis `npm run dev:api` dans un terminal et `npm run dev` dans un autre.
