---
title: Comment on entraîne un agent IA, expliqué avec le cours de Hugging Face
date: 2026-12-11
excerpt: Un agent ne produit pas une réponse mais une boucle d'appels d'outils. Ce que ça change pour l'entraînement, de la trace au masque de loss, et ce que donne un premier fine-tuning sur des traces d'un modèle plus fort.
tags: [Agents, Post-training, SFT, Hugging Face]
---

Hugging Face a ouvert un cours gratuit, le [Training Agents Course](https://huggingface.co/learn/training-agents-course/unit0/introduction), sur une question que beaucoup d'équipes se posent après avoir branché un LLM à des outils. Le modèle se débrouille, mais pas assez bien. Comment le rendre meilleur **dans sa propre boucle d'agent**, et pas seulement sur des réponses isolées ?

Cet article reprend les idées des unités publiées à ce jour (0 à 2) et les explique pas à pas. Les chiffres viennent tous du cours.

## Pourquoi entraîner son propre agent

On peut très bien utiliser un gros modèle par API. Le cours cite trois raisons de faire autrement.

- Les données ne doivent pas sortir, ou le modèle doit tourner en local.
- À gros volume, un petit modèle coûte beaucoup moins cher par token.
- Sur une tâche étroite, un petit modèle entraîné peut égaler un grand modèle généraliste.

## Le post-training en deux phrases

Un modèle **pré-entraîné** a lu énormément de texte et sait prédire le token suivant. Il sait continuer un texte, mais il ne suit pas les instructions et n'utilise pas d'outils de façon fiable.

Le **post-training** regroupe tout ce qui vient après et le transforme en assistant capable de résoudre des tâches. Trois méthodes dominent, le fine-tuning supervisé (SFT), la distillation et l'apprentissage par renforcement (RL). Les vrais modèles les combinent dans l'ordre qui leur convient.

## Ce qui change avec un agent

Un modèle de chat répond une fois, et cette réponse est l'exemple d'entraînement. Un agent travaille en boucle. Il appelle un outil, lit le résultat, décide de la suite, et recommence jusqu'à répondre sans appeler d'outil.

L'exemple fil rouge du cours est un petit agent de code. Le modèle est [Qwen3-1.7B](https://huggingface.co/Qwen/Qwen3-1.7B), les tâches viennent de MBPP (environ 1 000 petits exercices Python avec des tests), et le seul outil est `run_python`, qui exécute du code dans une session Python persistante.

<figure class="viz-fig">
<div class="viz" data-viz="agent-rollout"></div>
<figcaption>Le premier essai plante, le modèle lit l'erreur et la corrige. La note n'arrive qu'à la toute fin.</figcaption>
</figure>

Le deuxième appel ne redéfinit pas `is_not_prime`, et pourtant ça marche. La fonction avait été créée avant l'erreur et la session la garde, donc importer `math` suffisait.

## Le vocabulaire, une fois pour toutes

Les mots autour des agents sont utilisés de façon floue. Le cours fixe un sens pour chacun.

| Terme | Ce que c'est dans l'exemple |
|---|---|
| Modèle | Qwen3-1.7B, du texte en entrée et du texte en sortie, rien d'autre |
| Scaffolding | Le prompt de la tâche et la description de l'outil `run_python` |
| Harness | La boucle qui appelle le modèle, exécute ses appels d'outil et décide quand s'arrêter (six tours au plus) |
| Environnement | Le serveur qui exécute le code et lance les tests à la fin |
| Rollout | Une exécution de l'agent sur une tâche, du début à la réponse |
| Trajectoire | L'enregistrement de ce rollout, avec chaque message et chaque résultat d'outil |
| Trace | Une trajectoire stockée, en général dans un dataset d'entraînement |
| Récompense | La part des tests passés par la fonction finale |

Entraîner un agent, au sens du cours, veut dire mettre à jour **les poids du modèle** pour qu'il fasse mieux dans ce harness. Le scaffolding, le harness et l'environnement ne bougent pas.

## La trace vue par le code, puis par le modèle

Côté code, une trace est une simple liste de messages. La définition de l'outil est passée à part.

```python
messages = [
    {"role": "user",
     "content": "Task: Write a function to find the shared elements "
                "from the given two lists."},
    {"role": "assistant", "content": "", "tool_calls": [{
        "type": "function",
        "function": {
            "name": "run_python",
            "arguments": {"code": "def similar_elements(a, b):\n"
                                  "    return tuple(set(a) & set(b))"},
        },
    }]},
    {"role": "tool", "content": "(4, 5)\n"},
    {"role": "assistant",
     "content": "The function returns the shared elements."},
]
```

Le modèle, lui, ne voit jamais cette liste. Le **chat template** de son tokenizer la transforme en une seule chaîne de texte, qu'on obtient avec `tokenizer.apply_chat_template(messages, tools=tools, tokenize=False)`.

```output Ce que le modèle reçoit (simplifié)
<|im_start|>system
# Tools ... run_python ...<|im_end|>
<|im_start|>user
Task: Write a function to find the shared elements ...<|im_end|>
<|im_start|>assistant
<tool_call>{"name": "run_python", "arguments": {...}}</tool_call><|im_end|>
<|im_start|>user
<tool_response>(4, 5)</tool_response><|im_end|>
<|im_start|>assistant
The function returns the shared elements.<|im_end|>
```

Trois détails comptent pour l'entraînement. Les outils deviennent une partie du prompt système. Un appel d'outil n'est que du texte JSON entre deux balises, que le harness doit parser. Et le résultat de l'outil revient **dans un tour `user`**, alors que le modèle ne l'a pas écrit.

## Apprendre seulement de ce que le modèle a écrit

Si on entraîne sur toute la chaîne, le modèle apprend aussi à « écrire » les résultats de l'outil, ce qui n'a pas de sens. Il doit apprendre à les lire.

La solution s'appelle le **masque de loss**. On garde tout le texte en entrée, mais l'erreur n'est calculée que sur les tokens produits par l'assistant.

<figure class="viz-fig">
<div class="viz" data-viz="loss-mask"></div>
<figcaption>Sur les 321 tokens de cette trace, seuls les 79 écrits par le modèle servent à l'entraînement.</figcaption>
</figure>

Les 79 tokens n'incluent même pas les en-têtes de rôle, que le template ajoute tout seul. Le reste (prompt système, tâche, résultat de l'outil) sert uniquement de contexte.

## Trois façons d'apprendre, une seule forme

Toutes les méthodes du cours suivent le même schéma. Des rollouts produisent des trajectoires, et un trainer s'en sert pour mettre à jour les poids. Ce qui change, c'est qui fait les rollouts et quel signal arrive avec.

<figure class="viz-fig">
<div class="viz" data-viz="training-signals"></div>
<figcaption>En SFT on recopie un modèle plus fort, en distillation on suit ses probabilités, en RL le modèle apprend de ses propres essais notés.</figcaption>
</figure>

Le RL soulève un problème propre aux agents. La note n'arrive qu'après le dernier tour, et un seul chiffre ne dit pas quel tour a aidé. Savoir à quelle étape attribuer le mérite s'appelle le problème de **credit assignment**.

## Première méthode, le SFT sur les traces d'un professeur

Écrire des centaines de traces multi-tours à la main serait long et cher. Le raccourci est de laisser un modèle plus fort faire la tâche et d'enregistrer ce qu'il fait. La recette tient en trois étapes.

**Étape A, choisir un professeur.** Le cours prend [Qwen3-32B](https://huggingface.co/Qwen/Qwen3-32B), qui obtient 0,873 dans ce harness, contre environ 0,49 pour Qwen3-1.7B. Sa licence Apache 2.0 autorise l'entraînement sur ses sorties, ce qui n'est pas le cas de toutes les API commerciales.

**Étape B, le faire tourner dans le même harness.** Même prompt, même outil, même limite de six tours. Les traces ressemblent alors exactement aux runs qu'on veut obtenir de l'élève.

**Étape C, ne garder que les bons runs.** Chaque problème a des tests. Une trace n'est gardée que si tous passent. C'est le **rejection sampling**.

<figure class="viz-fig">
<div class="viz" data-viz="rejection-sampling"></div>
<figcaption>464 problèmes d'entraînement, 4 tentatives chacun. Sur 1 856 tentatives, 1 380 passent tous les tests et forment le dataset.</figcaption>
</figure>

Les problèmes d'entraînement et ceux d'évaluation viennent de splits différents de MBPP. Si l'évaluation fuitait dans les traces, le score monterait sans que le modèle progresse.

## Le résultat, et ce qu'il cache

Après environ cinq minutes d'entraînement sur ces 1 380 traces, l'élève passe de 0,480 à 0,719. Le gain est de +0,239, avec un intervalle à 95 % entre +0,194 et +0,283. Il comble environ 60 % de l'écart avec son professeur.

```output Évaluation dans le même job, 257 problèmes
Qwen3-1.7B (base)      0.480
Qwen3-1.7B après SFT   0.719
gain                  +0.239   [+0.194, +0.283]
problèmes             139 mieux, 23 moins bien, 95 identiques
```

Deux mesures supplémentaires montrent ce que le score seul ne dit pas.

**La récupération après erreur baisse.** Le modèle entraîné fait moins d'erreurs d'outil, mais quand il en fait une, il la corrige moins souvent. Le modèle de base récupère dans 26 à 33 % des cas selon les jobs, le modèle SFT dans 13 à 22 %. La raison est dans les données. Le professeur se trompe rarement, et seulement 4,7 % des traces gardées contiennent une erreur. L'élève n'a presque jamais vu comment se rattraper.

**Le modèle oublie un peu ailleurs.** Sur GSM8K, des problèmes de maths jamais vus pendant l'entraînement, le score passe de 0,838 à 0,796. Mesurer ce qu'on n'a pas entraîné fait partie de l'évaluation.

Le cours insiste sur une règle simple. Le modèle de base et le modèle entraîné s'évaluent **dans le même job**, sur des problèmes mis de côté, avec le même harness. D'un job à l'autre, un même modèle peut bouger de quelques centièmes sans rien changer.

## Les trois méthodes côte à côte

| | SFT | Distillation | RL |
|---|---|---|---|
| A besoin d'un modèle plus fort | :yes: | :yes: | :no: |
| A besoin d'une récompense | :no: | :no: | :yes: |
| Le modèle apprend de ses propres essais | :no: | :yes: | :yes: |
| Signal pour chaque token | :yes: | :yes: | :no: |
| Unité du cours | 2 | 3 | 4 à 6 |

## La suite du cours

Les unités 3 à 7 arrivent progressivement. Distillation on-policy, RL avec GRPO, environnements multi-tours sur de l'analyse de données, entraînement à grande échelle à travers un vrai harness d'agent, puis un projet final sur Qwen3.5-2B.

Tous les exercices tournent sur les HF Jobs, donc sans GPU personnel. Lire le cours est gratuit, faire tous les exercices des unités 1 à 6 coûte environ 21 à 22,50 dollars de calcul. Un certificat Fundamentals valide un modèle entraîné qui gagne au moins 0,03 sur le modèle de base.
