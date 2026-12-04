---
title: Le Top 10 OWASP des applications LLM en 2026, risque par risque
date: 2026-12-04
excerpt: L'OWASP a publié l'édition 2026 de son Top 10 des risques pour les applications LLM. Les dix risques expliqués simplement, et placés sur le parcours d'une requête, de la question de l'utilisateur jusqu'à la sortie.
tags: [Sécurité IA, OWASP, LLM, RAG, Agents]
---

Une application LLM ne se résume pas au modèle. Entre la question de l'utilisateur et la réponse affichée, la requête traverse une base de documents, un prompt assemblé par l'application, parfois des outils, puis une interface qui affiche le résultat. Chaque étape est une porte d'entrée possible pour un attaquant.

L'**OWASP** (Open Worldwide Application Security Project) recense ces portes dans son **Top 10 for LLM Applications**. L'édition 2026, publiée en août 2026 par l'OWASP GenAI Security Project, s'appuie pour la première fois sur des incidents réels. Les auteurs en ont compilé 7 714 et les ont croisés avec le vote de la communauté, qui garde environ les trois quarts du poids dans le classement.

Deux précisions avant de commencer.

- **Le rang est une priorité moyenne**, calculée pour l'ensemble des applications. Il ne dit pas ce qui est le plus grave dans la vôtre. Une application sans outils est peu exposée à LLM03, même s'il est troisième.
- **Le numéro est un identifiant lié à l'édition.** On écrit `LLM03:2026`, toujours avec l'année.

## Le parcours d'une requête

Prenons une application RAG classique, avec un agent capable d'appeler des outils. L'utilisateur pose une question. Le retriever cherche les passages utiles dans la base vectorielle. L'application assemble le prompt (consignes cachées, passages, question) et l'envoie au modèle. Le modèle peut appeler des outils, puis il produit une réponse que l'application affiche ou transmet à un autre système.

Voici où chacun des dix risques entre sur ce parcours.

<figure class="viz-fig">
<div class="viz" data-viz="owasp-flow"></div>
<figcaption>Chaque étape s'allume avec les risques qui la concernent. Certains risques apparaissent à plusieurs endroits.</figcaption>
</figure>

## Les dix risques

### LLM01 · Prompt Injection

Le modèle ne fait pas la différence entre une consigne et une donnée. Tout texte qu'il lit peut donc changer son comportement, que ce texte vienne de l'utilisateur, d'une page récupérée, de la sortie d'un outil, d'une image, d'un audio ou de sa mémoire.

**Où il entre.** Dans la question de l'utilisateur (injection directe) et dans les documents récupérés (injection indirecte). La seconde est la plus sournoise, car l'utilisateur lui-même n'a rien demandé de malveillant.

<figure class="viz-fig">
<div class="viz" data-viz="injection-paths"></div>
<figcaption>À gauche, l'attaque est dans la question. À droite, elle est cachée dans une page que l'application va chercher toute seule.</figcaption>
</figure>

**Un exemple.** Une page web que l'assistant doit résumer contient une consigne cachée. Elle lui fait insérer une image Markdown dont l'URL emporte le contenu de la conversation.

**La première défense.** L'OWASP propose la *Rule of Two*. Un agent qui réunit à la fois une entrée non fiable, l'accès à des données sensibles et la capacité d'agir vers l'extérieur doit être limité, avec une validation humaine de chaque action. Les actions privilégiées ou irréversibles passent toujours par une confirmation.

### LLM02 · Sensitive Information Disclosure

Une donnée confidentielle sort par un canal que son propriétaire n'a pas autorisé. La réponse finale, bien sûr, mais aussi les arguments envoyés à un outil, les traces de raisonnement, les logs, les embeddings, et même le temps de réponse ou la longueur du texte.

**Où il entre.** Dans le contexte assemblé, c'est-à-dire tout ce qu'on donne au modèle, et dans la réponse, tout ce qui en sort.

**Un exemple.** Un bot de support, poussé par une injection, affiche son prompt système et la clé d'API qui y était écrite.

**La première défense.** Vérifier les droits d'accès dans la requête de recherche elle-même, avant que le passage n'arrive au modèle. Filtrer après la génération ne rattrape pas un document déjà lu. Et garder les secrets hors du prompt.

### LLM03 · Excessive Agency

Dès qu'un LLM a des outils, une sortie fausse, ambiguë ou manipulée peut devenir une action. Les causes sont toujours les mêmes, trop de fonctions, trop de permissions ou trop d'autonomie.

**Où il entre.** Dans les outils et les actions de l'agent.

**Un exemple.** Un assistant qui lit les mails et peut aussi en envoyer reçoit un mail piégé, puis transfère toute la boîte à l'attaquant. Plus banal, un outil de base de données a les droits `UPDATE` et `DELETE` alors que la tâche n'a besoin que de `SELECT`.

**La première défense.** Donner le minimum d'outils et de droits, agir avec l'identité de l'utilisateur, et vérifier les autorisations dans du code classique. On ne demande pas au modèle si une action est permise.

### LLM04 · Supply Chain

Le modèle, ses adaptateurs, les jeux de données, les services de conversion et les dépendances viennent souvent de tiers. Chacun peut être altéré ou remplacé.

**Où il entre.** Dans le modèle et dans tout ce qui sert à le construire et à le déployer.

**Un exemple.** Un pipeline charge un modèle par son seul nom. Le compte d'origine disparaît, un attaquant reprend le même nom et publie un modèle piégé qui exécute du code au chargement.

**La première défense.** Tenir un inventaire signé des modèles, adaptateurs et datasets (SBOM et AI-BOM), et désigner chaque artefact par son empreinte plutôt que par un tag qui peut changer.

### LLM05 · Data and Model Poisoning

Les données qui servent à entraîner, affiner ou alimenter le modèle sont manipulées pour lui faire apprendre un comportement nuisible. Une fois appris, ce comportement est souvent difficile à corriger sans réentraîner.

**Où il entre.** Dans les données d'entraînement et de fine-tuning, dans les poids publiés, et dans la base de documents du RAG.

**Un exemple.** Des documents modifiés dans une base de connaissances interne remontent dans les réponses et orientent de mauvaises décisions.

**La première défense.** Suivre la provenance des données et des modèles, valider ce qui entre, et traiter les templates de chat et les configurations de tokenizer comme du code sensible.

### LLM06 · Unbounded Consumption

Chaque appel coûte du calcul et de l'argent. Sans limites, un attaquant peut épuiser les ressources, faire exploser la facture ou extraire le modèle à force de requêtes. Le tout pour un coût très faible de son côté.

**Où il entre.** Dans le modèle et l'infrastructure qui le sert, surtout quand un agent enchaîne les appels.

**Un exemple.** Un outil malveillant pousse un agent dans une boucle d'appels sans fin, qui consomme des tokens à chaque tour.

**La première défense.** Limiter en tokens et pas seulement en nombre de requêtes, fixer un plafond de dépense qui arrête l'inférence, et donner à chaque exécution d'agent un nombre maximal d'étapes, une durée et un budget.

### LLM07 · Misinformation

Une réponse fausse mais crédible devient dangereuse quand elle déclenche une décision, un workflow ou l'action d'un agent. L'erreur se transforme alors en action.

**Où il entre.** Dans la réponse, dès qu'elle sert à autre chose qu'à être lue.

**Un exemple.** Un assistant de code recommande un paquet qui n'existe pas. Un attaquant l'a enregistré à l'avance, et le développeur l'installe.

**La première défense.** Vérifier une affirmation dans une source fiable avant d'agir, contrôler les arguments d'un outil avant de l'exécuter, et demander une validation pour les actions à fort impact.

### LLM08 · Hidden Context Exposure

L'application place dans le contexte des éléments que l'utilisateur ne voit pas, comme le prompt système, des règles internes ou la description des outils. Ces éléments peuvent être extraits ou devinés, et l'OWASP conseille de partir du principe qu'ils le seront.

**Où il entre.** Dans le prompt assemblé.

**Un exemple.** À force de questions, un attaquant obtient la liste des outils et de leurs paramètres. Il sait alors exactement quoi viser avec une injection.

**La première défense.** Aucun identifiant ni réglage sensible dans le contexte caché, et aucune sécurité qui repose seulement sur une consigne du prompt. Les droits et les filtres se vérifient dans du code, en dehors du modèle.

### LLM09 · Vector and Embedding Weaknesses

La couche de recherche par similarité, entre les données et le prompt, a ses propres failles. Elles exploitent la géométrie des embeddings plutôt que l'obéissance du modèle, et beaucoup fonctionnent même quand le contenu récupéré semble inoffensif.

**Où il entre.** Dans la base vectorielle et le retriever.

**Un exemple.** Une sauvegarde de la base vectorielle traîne dans un stockage cloud mal configuré. L'attaquant reconstruit une bonne partie des textes d'origine à partir des vecteurs, données personnelles comprises. Un embedding n'est pas une donnée anonyme.

**La première défense.** Filtrer par utilisateur ou par client à l'intérieur de la requête d'index, protéger les embeddings comme les documents sources, et ne jamais renvoyer les scores de similarité bruts au client.

### LLM10 · Improper Output Handling

La sortie du modèle part vers d'autres systèmes, un navigateur, une base SQL, un shell, un template d'email. Si elle n'est pas validée, celui qui contrôle le prompt contrôle aussi ce qui s'exécute ensuite (XSS, SSRF, exécution de code).

**Où il entre.** Dans tout ce qui consomme la réponse.

<figure class="viz-fig">
<div class="viz" data-viz="output-exfil"></div>
<figcaption>Une image Markdown suffit à faire sortir une donnée. Avec une liste de domaines autorisés, la même réponse ne déclenche plus rien.</figcaption>
</figure>

**Un exemple.** Une fonctionnalité transforme les demandes des utilisateurs en SQL et exécute la requête sans relecture. Une demande de suppression de toutes les tables peut passer.

**La première défense.** Traiter la sortie du modèle comme une entrée non fiable, l'encoder selon sa destination (HTML, requêtes SQL paramétrées), et désactiver par défaut le chargement automatique des images Markdown.

## Le récapitulatif

| Risque | Où il entre | Première défense |
|---|---|---|
| LLM01 Prompt Injection | Question, documents, outils | Rule of Two, validation humaine |
| LLM02 Sensitive Information Disclosure | Contexte, réponse | Droits vérifiés avant la recherche |
| LLM03 Excessive Agency | Outils | Moindre privilège, autorisation dans le code |
| LLM04 Supply Chain | Modèle, dépendances | Inventaire signé, artefacts par empreinte |
| LLM05 Data and Model Poisoning | Données, poids, base RAG | Provenance et validation des données |
| LLM06 Unbounded Consumption | Modèle, infrastructure | Limites en tokens, plafond de dépense |
| LLM07 Misinformation | Réponse | Vérifier avant d'agir |
| LLM08 Hidden Context Exposure | Prompt assemblé | Aucun secret dans le contexte caché |
| LLM09 Vector and Embedding Weaknesses | Base vectorielle, retriever | Filtrage dans la requête d'index |
| LLM10 Improper Output Handling | Sortie | Sortie traitée comme non fiable |

## Ce qu'il faut retenir

- **Le modèle n'est qu'un point du parcours.** La plupart des risques entrent avant lui, par les documents et le prompt, ou après lui, par les outils et la sortie.
- **Une consigne dans le prompt ne remplace pas un contrôle dans le code.** Les droits, les limites et les filtres se vérifient en dehors du modèle.
- **Dès que le modèle agit**, avec des outils, une mémoire et des effets réels, l'OWASP renvoie aussi à un second référentiel, le Top 10 for Agentic Applications. Les deux se lisent ensemble.

Les prochains articles reprendront chaque zone du parcours, avec la façon de la sécuriser concrètement.

## Sources

- [OWASP GenAI LLM Top 10 2026](https://genai.owasp.org/resource/owasp-genai-llm-top-10-2026/), le document officiel
- [OWASP GenAI Security Project](https://genai.owasp.org/)
