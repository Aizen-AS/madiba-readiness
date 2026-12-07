# Plateforme de suivi du site readiness MADIBA

Mesure l'avancement du site MADIBA par rapport à la checklist réglementaire
(108 critères, 13 domaines, 3 jalons).

## Fonctionnement

- **Readiness** = poids des critères atteints ÷ poids total des critères applicables.
- Un jalon est franchi quand tous ses critères de poids 3 sont atteints.
- Un critère ne passe à « Atteint » qu'avec au moins une preuve ; « Bloqué » et
  « Non applicable » exigent un motif. Ces règles sont appliquées par la base.
- Chaque lundi à 6 h (UTC), une photo des KPI est enregistrée (courbe d'évolution
  et date prévue).

## Technique

- Interface : React + Vite
- Base de données, connexion, stockage des preuves : Supabase (projet `madiba-readiness`, Paris)
- Hébergement : Vercel (déploiement automatique à chaque mise à jour de la branche `main`)

## Accès

L'accès aux données est réservé aux e-mails de la table `autorises`
(rôle `editeur` ou `lecteur`). Pour ajouter quelqu'un, insérer son e-mail dans
cette table depuis le tableau de bord Supabase, puis lui demander de créer son
compte sur la page de connexion.

## Développement local

```
npm install
npm run dev
```

Les variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` sont facultatives :
les valeurs du projet sont déjà dans `src/supabase.js` (clé publique, protégée
par les règles de sécurité de la base).
