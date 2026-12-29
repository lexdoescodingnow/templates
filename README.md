# Lex’s template collection

**[Open the template directory](https://lexdoescodingnow.github.io/templates/directory/)** to browse by flavour, find either character, preview a design and copy its JCink posting code. The directory includes ship collections, the Leafie Awards, [Bramble Match and Chat](https://lexdoescodingnow.github.io/templates/directory/#group=bramble), iMessage, FaceTime, [Mille-feuille](https://lexdoescodingnow.github.io/templates/directory/#group=mille-feuille), Petal and Traitors. It opens in dark mode and remembers your theme on this device. Expand the edit fields in a Bramble or Mille-feuille preview to customise the post before copying.

[Collection masterposts](forum-posts/README.md) · [Download the complete forum-post pack](forum-posts.zip) · [Corrections and verification](forum-posts/AUDIT.md)

The original forum-post pack covers 950 designs across 61 themed collections. Every design in the forum masterposts appears as a rendered preview above its complete copyable code. Larger collections also have numbered post parts.

Bingsu is listed as two separate sets: [Thaw — 15 current designs](bingsu/README.md) and [Legacy — 11 earlier designs](bingsu/LEGACY.md). Bread is also separated into [Second Rise — 15 current designs](bread/README.md) and [Legacy — 27 earlier designs](bread/LEGACY.md). The citrus generations are now [Clementine — 15 Softlight designs for Siwoo & Yuseop](clementine/README.md) and [Tangerine — 15 original designs for Arthur & Nate](tangerine/README.md). Macadamia is separated into [Orchard — 15 newer designs](macadamia/README.md) and [Legacy — 11 older designs](macadamia/LEGACY.md), both for Journey & Kai. Oats has [Millhouse — 15 newer designs](oats/README.md) and [Legacy / Harvest — 15 older designs](oats/LEGACY.md), both for Chen & Song. Sake has [Brew — 15 newer designs](sake/README.md) and [Legacy — 11 older designs](sake/LEGACY.md), both for Jett & Miles. Together these make 66 entries in the forum collection index.

Download and extract the pack, then open `forum-posts/index.html` to browse the collections and copy individual templates or complete forum posts. Paste the `.txt` masterposts or numbered parts into the forum editor; the `.html` files are browser previews.

Shared CSS remains hosted in this repository. Posting snippets inherit member group colours and use the forum’s light/dark mode. See each flavour’s folder for its original editors and source files.

The [standalone stylesheet repair](forum-posts/STYLESHEET-REPAIR.md) updates Boba and 46 other collections to fresh CSS files without stylesheet import dependencies. Use the current forum masterposts to adopt their revised loaders in existing forum posts.

[Milk](milk/README.md) is Freddie & Ollie’s current collection, replacing Italian Cuisine with 15 redesigned templates. Existing snippet addresses remain compatible.

[Fig](fig/README.md) is Seojun & Wenjun’s current collection, replacing Portuguese Cuisine with 15 redesigned templates. Existing snippet addresses remain compatible.

[Cereal · First Pour](cereal/README.md) adds 15 original templates for Hoseong & Sam, with an [editable preview](cereal/cereal-collection-preview.html), [forum masterpost](forum-posts/cereal-forum-masterpost.txt), and [complete download](cereal/cereal-collection.zip).

[Cashew · The Curved Line](cashew/README.md) adds 15 original designs for Cookie & Yiyun, with an [editable preview](cashew/cashew-collection-preview.html), [forum masterpost](forum-posts/cashew-forum-masterpost.txt), and [complete download](cashew/cashew-collection.zip).

[Potato · Earth & Edge](potato/README.md) adds 15 original designs for Minwoo & Phoenix, with an [editable preview](potato/potato-collection-preview.html), [forum masterpost](forum-posts/potato-forum-masterpost.txt), and [complete download](potato/potato-collection.zip).

[Strawberry · Field Notes](strawberry/README.md) adds 15 designs for Jaehoon & Jinseok, with an [editable preview](strawberry/strawberry-collection-preview.html), [forum masterpost](forum-posts/strawberry-forum-masterpost.txt), and [complete download](strawberry/strawberry-collection.zip). The collection retains their flavour identity with neutral wording.

[Cucumber · Cool Current](cucumber/README.md) adds 15 original designs for Tao & Zhiyuan, with an [editable preview](cucumber/cucumber-collection-preview.html), [forum masterpost](forum-posts/cucumber-forum-masterpost.txt), and [complete download](cucumber/cucumber-collection.zip).

[Lychee · Orchard Glass](lychee/README.md) includes five threads, five comms and five buds for Jinho & Suho. [Editable preview](lychee/lychee-collection-preview.html) · [Forum masterpost](forum-posts/lychee-forum-masterpost.txt)

## Maintaining the directory

For Mille-feuille, edit `mille-feuille/editor.js` and run `node mille-feuille/build.cjs` to refresh both snippets and their masterpost.

After adding or renaming a template in a collection masterpost, run `node directory/build.cjs` and commit the updated `directory/catalogue.json` alongside the source. To refresh the live site, run `node directory/pages.cjs PATH_TO_GH_PAGES_WORKTREE`, then commit and push the copied files on `gh-pages`. The directory reads posting code directly from the masterposts and standalone snippets.
