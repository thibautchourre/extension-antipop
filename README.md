# AntiPop

Extension pour Chrome, Brave, Edge et les autres navigateurs Chromium. Elle bloque les liens qui quittent le site, uniquement sur l’onglet où elle est activée.

Désactivée par défaut. Fermer l’onglet ou le navigateur retire l’activation.

## Installation

1. Ouvre `chrome://extensions`, `brave://extensions` ou `edge://extensions`.
2. Active le mode développeur.
3. Clique sur **Charger l’extension non empaquetée** et choisis ce dossier.

Chrome 111 ou plus récent.

## Utilisation

1. Ouvre le site à filtrer.
2. Clique sur l’icône AntiPop et active l’interrupteur, ou utilise **Alt+Shift+L**.
3. Le filtre ne concerne que cet onglet, et seulement tant que tu restes sur le même site.

Le raccourci se change dans `chrome://extensions/shortcuts` (ou l’équivalent Brave / Edge).

Quand un lien est bloqué, un compteur apparaît sur l’icône et une pastille propose **Ouvrir quand même** pendant quelques secondes. Échap ferme la pastille. Le compteur repart à zéro à chaque chargement de page.

Les pages internes du navigateur (`chrome://`, `brave://`, `edge://`, fichiers locaux) ne peuvent pas être filtrées.

## Ce qui passe, ce qui est bloqué

Le « site » est le domaine enregistrable (Public Suffix List) : `docs.exemple.fr` et `www.exemple.fr` comptent comme le même site. Un lien vers `autre-site.fr` est bloqué.

Bloqués, seulement si l’extension est active sur l’onglet :

- clic, clic milieu, Ctrl/Cmd/Maj+clic, et liens `target="_blank"` vers un autre site ;
- `window.open` vers un autre site.

Laissés passer : liens du même site, ancres, `mailto:`, et tout ce qui n’est pas `http` ou `https`.

## Licence

Code de l’extension : [MIT](LICENSE).

Les données de suffixes publics dans `psl-data.js` et `main-world.js` viennent de la [Public Suffix List](https://publicsuffix.org/) et restent sous [Mozilla Public License 2.0](https://mozilla.org/MPL/2.0/).
