City and streetscape assets — 0.4.5
===================================

The December 2, 2026 city update adds a six-by-six arcade plaza based on the
owner-supplied limestone plaza references, a flowering bush in a stone planter,
and generated dirt, limestone and concrete road surfaces. The standalone
monument, fountain and previously assembled town square are now selected by
the runtime model registry. The town square retains its three fountains and
four faction banners; its exported cloth remains static.

Generation and provenance
-------------------------

The new models use Meshy image-to-3D, Smart Topology ``meshy-t2``, with
``meshy-n1`` 2K base-color textures. The arcade plaza has 14,522 triangles
against a 15,000 budget; the flowering bush has 3,832 against a 5,000 budget.
Each task reports 15 consumed credits, 30 total. The producing tasks are:

* Arcade plaza: ``01a23776-13eb-773e-8027-1231723474cb``.
* Flowering bush: ``01a23776-9300-74ae-98e5-5dae643ec60d``.

The plaza input is the owner's supplied three-quarter view. Its source rights
have not been independently verified. The bush uses the earlier generated
flowering-planter reference. The new bank portrait and the three road textures
use the built-in OpenAI image-generation tool. Construction portraits for the
decorations are local renders of their actual textured runtime models.

Runtime files and sanitized task records are in
``apps/web/public/assets/city-polish/v1``. Construction portraits and their
hashes are registered in ``assets/campaign-polish/v1/manifest.json``. Original
references, full prompts, CLI responses and signed download sidecars remain in
the ignored ``.local-authoring/city-polish/v1`` directory. No private download
URLs or credentials are included in the public records. These records establish
processing provenance and integrity, without asserting exclusive copyright or
independent clearance of the supplied reference.

Rendering and gameplay
----------------------

Road UVs share map coordinates so adjacent tiles join continuously. Concrete
roads unlock in age two, cost four gold and two stone per tile, and carry
freight faster than stone roads. Dragged strokes can upgrade completed dirt
or stone roads; lower-grade strokes preserve higher-grade roads.

Land buildings receive a thin limestone apron. The level-one trading harbor
uses the same timber kit surface for its apron and jetties; later levels retain
stone quays. The civic center's visual scale increases ten percent while its
construction footprint stays six by six.

``node tools/render-city-assets.mjs`` renders every integrated civic decoration
under the desktop content-security policy. It checks decoded textures, GPU
upload, lower triangle counts on low quality, and preserved dimensions. Low
quality retains each model's geometry design and textures; the flowering bush
still has visibly angular foliage at close range. Rendered checks and UI
screenshots are saved in ignored ``artifacts/city-polish``.
