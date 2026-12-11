---
title: Comment on apprend à un modèle à utiliser des outils
date: 2026-12-11
excerpt: Un modèle qui cherche sur le web ou appelle une API ne fait en réalité qu'écrire du texte. Comment on lui apprend à bien le faire, expliqué simplement avec le cours de Hugging Face sur l'entraînement des agents.
tags: [Agents, LLM, Post-training, Hugging Face]
---

Quand un assistant IA cherche sur le web, lance du code ou consulte votre agenda, on a l'impression qu'il « agit ». En réalité, un modèle de langage ne sait faire qu'une chose, écrire du texte. Alors comment les grands labos arrivent-ils à des modèles qui utilisent des outils correctement, plusieurs fois de suite, et qui se rattrapent quand ça rate ?

Hugging Face vient d'ouvrir un cours gratuit sur ce sujet, le [Training Agents Course](https://huggingface.co/learn/training-agents-course/unit0/introduction). Cet article en reprend le principe, sans code, avec un exemple du quotidien.

## Le modèle n'exécute rien, il demande

Prenons un assistant qui a accès à un outil météo. Vous lui demandez si vous devez prendre un parapluie demain à Lyon.

Le modèle ne va pas sur un site météo. Il écrit simplement, dans un format convenu, une phrase du genre « je veux appeler l'outil météo avec la ville Lyon ». C'est un programme autour du modèle qui lit cette demande, appelle vraiment le service météo, puis recolle le résultat dans la conversation.

Ce programme autour s'appelle le **harness**. Le modèle plus son harness forment ce qu'on appelle un **agent**. Quand on dit qu'on entraîne un agent, on ne touche ni au harness ni aux outils. On change uniquement le modèle, pour qu'il écrive de meilleures demandes et de meilleures réponses.

## Un agent ne répond pas une fois, il boucle

Un chatbot classique reçoit une question et répond. Un agent, lui, enchaîne les étapes. Il demande un outil, lit le résultat, décide de la suite, et recommence jusqu'à pouvoir répondre.

<figure class="viz-fig">
<div class="viz" data-viz="agent-rollout"></div>
<figcaption>Le premier appel échoue à cause d'une faute de frappe. Le modèle lit l'erreur, corrige, puis répond.</figcaption>
</figure>

Tout cet échange, de la question à la réponse finale, s'appelle une **trace**. C'est la matière première de l'entraînement. On n'apprend plus au modèle à donner une bonne réponse, on lui apprend à mener une bonne trace du début à la fin.

Remarquez aussi quand arrive la note. On ne sait si l'agent a bien travaillé qu'à la toute fin, quand on vérifie sa réponse. Cette idée va compter plus loin.

## Point de départ, un modèle qui sait juste écrire

Tout commence par le **pré-entraînement**. Le modèle lit une énorme quantité de texte et apprend à deviner le mot suivant. À ce stade, il sait continuer une phrase, mais il ne sait ni suivre une consigne ni utiliser un outil de façon fiable.

Tout ce qui vient après s'appelle le **post-training**. C'est là qu'on lui apprend à être un assistant, puis un agent. Les modèles que vous utilisez au quotidien passent tous par cette étape, souvent plusieurs fois.

## Le modèle apprend seulement de ses propres lignes

Pendant l'entraînement, on montre au modèle des traces complètes. Mais toutes les lignes ne se valent pas. La question de l'utilisateur et la réponse de l'outil météo n'ont pas été écrites par le modèle. Il doit apprendre à les **lire**, pas à les inventer.

On fait donc une chose simple. Le modèle reçoit toute la conversation, mais on ne le corrige que sur les lignes qu'il a lui-même écrites.

<figure class="viz-fig">
<div class="viz" data-viz="loss-mask"></div>
<figcaption>Les lignes en violet sont celles sur lesquelles le modèle est corrigé. Le reste sert de contexte.</figcaption>
</figure>

Sans ça, le modèle finirait par inventer lui-même des résultats d'outil, par exemple annoncer qu'il pleut sans avoir rien demandé. Dans l'exemple du cours, sur une trace de 321 tokens, seuls 79 servent à corriger le modèle.

## Trois façons d'apprendre

Pour comprendre les trois grandes méthodes, imaginez un apprenti cuisinier.

- Il peut **regarder un chef** cuisiner et refaire exactement les mêmes gestes. C'est le fine-tuning supervisé, ou SFT.
- Il peut **cuisiner lui-même** pendant que le chef, à côté, lui dit à chaque geste ce que lui aurait fait. C'est la distillation.
- Il peut **cuisiner seul** et recevoir une note quand le plat est servi. C'est l'apprentissage par renforcement, ou RL.

<figure class="viz-fig">
<div class="viz" data-viz="training-signals"></div>
<figcaption>Les trois méthodes ont la même forme. Ce qui change, c'est qui fait la tâche et d'où vient la leçon.</figcaption>
</figure>

Les grands labos combinent ces méthodes. Un modèle passe souvent par une phase d'imitation, puis par du renforcement, parfois en plusieurs tours, et les petits modèles sont souvent distillés à partir de grands.

## Comment on fabrique les exemples à imiter

Pour la première méthode, il faut des milliers de traces réussies. Les écrire à la main serait interminable. L'astuce est de faire travailler un modèle plus gros et plus fort, et d'enregistrer ce qu'il fait.

Dans le cours, un gros modèle (Qwen3-32B) résout des petits exercices de programmation, et chaque exercice vient avec des tests automatiques. On lui fait tenter chaque exercice quatre fois, et on ne garde que les essais qui passent tous les tests.

<figure class="viz-fig">
<div class="viz" data-viz="rejection-sampling"></div>
<figcaption>464 exercices, 4 essais chacun. Sur 1 856 essais, 1 380 réussissent et deviennent les exemples à imiter.</figcaption>
</figure>

Ce tri s'appelle le **rejection sampling**. Les tests jouent le rôle d'un correcteur automatique. C'est pour ça que le code est un terrain d'entraînement idéal, on sait toujours vérifier si la réponse est juste.

## Ce que ça donne, et ce que ça cache

Un petit modèle (Qwen3-1.7B) est ensuite entraîné à imiter ces 1 380 traces. Le score mesure la part des tests réussis. Avant, le petit modèle était à environ 48 %. Après à peine cinq minutes d'entraînement, il passe à environ 72 %. Le gros modèle, lui, est à 87 %. Le petit a donc rattrapé une bonne partie de son retard.

Le cours montre aussi deux effets moins visibles.

**Il se rattrape moins bien après une erreur.** Le modèle entraîné se trompe moins souvent, mais quand il se trompe, il corrige moins bien qu'avant. La raison est logique. Le gros modèle se trompait rarement, donc presque aucun exemple ne montrait comment se relever d'une erreur. On apprend mal ce qu'on n'a jamais vu.

**Il oublie un peu le reste.** Sur des problèmes de maths qu'il n'a jamais revus pendant l'entraînement, son score baisse légèrement. Se spécialiser a un coût, et il faut le mesurer.

C'est exactement pour ça que les labos ne s'arrêtent pas à l'imitation. Avec le renforcement, le modèle apprend de **ses propres essais**, erreurs comprises.

## Pourquoi la note à la fin complique tout

En renforcement, l'agent ne reçoit sa note qu'une fois la tâche terminée. Pensez à un match de football gagné 1 à 0. On sait que l'équipe a gagné, mais quelle passe, vingt minutes plus tôt, a vraiment fait la différence ?

C'est le même problème pour un agent qui a fait dix appels d'outils avant de répondre. Trouver quelles étapes méritent le crédit s'appelle le **credit assignment**, et c'est l'une des grandes difficultés de l'entraînement des agents. Les unités suivantes du cours y sont consacrées, avec un environnement isolé pour chaque essai de l'agent.

## Les trois méthodes côte à côte

| | Imiter (SFT) | Être corrigé (distillation) | Essayer (RL) |
|---|---|---|---|
| A besoin d'un modèle plus fort | :yes: | :yes: | :no: |
| A besoin d'une note automatique | :no: | :no: | :yes: |
| Le modèle apprend de ses propres erreurs | :no: | :yes: | :yes: |
| La leçon arrive à chaque mot | :yes: | :yes: | :no: |

## Pour aller plus loin

Le cours de Hugging Face publie ses unités au fur et à mesure. Les prochaines couvrent la distillation, le renforcement, et l'entraînement sur des tâches plus longues, comme analyser des fichiers de données. Les exercices tournent sur les machines de Hugging Face, donc pas besoin de GPU chez soi.

Si vous retenez une seule chose, retenez celle-ci. Un modèle qui utilise des outils n'a rien de magique. Il a vu énormément de traces, il a été corrigé sur ses propres lignes, et il a été noté sur le résultat final.
