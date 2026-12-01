Authorship claims and cryptographic provenance
==============================================

.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov

Claim and evidence
-------------------

``0xMasharipov`` is the maintainer and identified project authorship claimant.
The official repository is https://github.com/0xMasharipov/Petunya-Dominion. Other
contributors and independently licensed components retain their own rights.
The policy makes no assertion that every generated asset has exclusive copyright.

No pre-existing configured Git signing identity was available when this mechanism
was introduced. A new private author key has not been invented or embedded in the
repository. Historical Git author fields, emails and dates remain self-reported
records. The workflow instead creates verifiable, current repository-origin
attestations using GitHub's OIDC identity and Sigstore.

What the source workflow signs
--------------------------------

``tools/project-provenance.mjs`` reads **committed Git objects**, including symlink
contents as stored in Git, rather than the working directory. Untracked local
files, credentials, raw downloads and unrelated uncommitted edits are excluded.
It records:

* ``source-origin.json``: source commit/tree, claimed maintainer, file paths,
  byte lengths, SHA-256 hashes, and a canonical content-set SHA-256 digest.
* ``source-inventory.spdx.json``: SPDX 2.3 file and npm-lockfile dependency inventory,
  custom project license text, independent dependency declarations, and
  ``NOASSERTION`` for uncertain conclusions. It includes build/optional dependencies;
  it is not a complete installed-binary SBOM or an audited rights-clearance report.
* ``source-origin.sigstore.json``: the verification bundle emitted by GitHub's
  attestation action, after a successful workflow. It is a signature record,
  not a private key.

The source digest hashes UTF-8 ``JSON.stringify`` of the path-sorted
``[{path,sha256}, ...]`` list followed by one LF. Each path is relative to the
repository. SPDX's legacy package-verification SHA-1 is also emitted for format
interoperability; SHA-256 is the content-integrity digest used by this record.
The record-generation time is not claimed as the historical creation time of files.

Generate an unsigned local inventory with ``npm run provenance:generate``.
Only a successfully verified GitHub workflow bundle establishes that workflow's
origin; a locally generated JSON/hash alone is not a signed authorship proof.

Verify a signed source record
------------------------------

Choose a successful run of the `Source provenance workflow <https://github.com/0xMasharipov/Petunya-Dominion/actions/workflows/provenance.yml>`_.
Use GitHub CLI with your normal account authentication::

   gh run list --repo 0xMasharipov/Petunya-Dominion --workflow provenance.yml
   gh run download RUN_ID --repo 0xMasharipov/Petunya-Dominion --name project-provenance --dir provenance
   gh attestation verify provenance/source-origin.json --repo 0xMasharipov/Petunya-Dominion --bundle provenance/source-origin.sigstore.json --signer-workflow 0xMasharipov/Petunya-Dominion/.github/workflows/provenance.yml
   gh attestation verify provenance/source-inventory.spdx.json --repo 0xMasharipov/Petunya-Dominion --bundle provenance/source-origin.sigstore.json --signer-workflow 0xMasharipov/Petunya-Dominion/.github/workflows/provenance.yml

Read the verified signing identity, source commit and workflow details. Compare
``sourceCommit`` to the intended public commit; an authentic older snapshot is
not evidence about later changes. Do not trust a bundle merely because a file
with that name exists. Verification must succeed against the expected repository
and workflow identity. GitHub CLI's offline verification has additional trusted-root
requirements; the commands above assume network access.

Installer provenance
---------------------

Future desktop release jobs attest the executable/AppImage **after building and
testing it in the same native job**. Verify those downloads with::

   gh attestation verify ./Petunya-Dominion-VERSION-Windows-x64-Setup.exe --repo 0xMasharipov/Petunya-Dominion --signer-workflow 0xMasharipov/Petunya-Dominion/.github/workflows/desktop-release.yml
   gh attestation verify ./Petunya-Dominion-VERSION-Linux-x86_64.AppImage --repo 0xMasharipov/Petunya-Dominion --signer-workflow 0xMasharipov/Petunya-Dominion/.github/workflows/desktop-release.yml

The existing v0.3.0 installers were built before installer attestation was added.
Use that release's published ``SHA256SUMS.txt``; do not claim a later source-record
signature is their original build signature. New legal notices/packaging settings
apply to future builds, without overwriting or silently relicensing old binaries.

Limits
-------

A verified signature establishes the origin of a recorded artifact and protects
its integrity relative to that identity. It does not determine first human
creation, transfer third-party rights, register a copyright, prove every licensing
claim, authenticate the maintainer's legal name, or certify the code as safe.
Copyright registration, dated design records, contributor agreements and legal
advice are separate evidence/processes. The record is deliberately not presented
as a conclusive cryptographic proof of legal authorship.

References
-----------

* `GitHub artifact attestations <https://docs.github.com/en/actions/concepts/security/artifact-attestations>`_
* `Generate and verify attestations <https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/use-artifact-attestations>`_
* `SPDX license expressions <https://spdx.github.io/spdx-spec/v2.2.2/SPDX-license-expressions/>`_

Repository rename and historical attestations
--------------------------------------------

The repository was renamed from ``0xMasharipov/Petunya_Wars`` to
``0xMasharipov/Petunya-Dominion`` on 2026-12-01. Existing source records and
release attestations through v0.4.1 retain their original signed repository and
workflow identity. Do not edit historical inventories or signature bundles.

For those earlier attestations, use ``--repo 0xMasharipov/Petunya_Wars`` and
``--signer-workflow 0xMasharipov/Petunya_Wars/.github/workflows/provenance.yml``
(or ``desktop-release.yml`` for installers). The commands above use the new
identity for attestations generated after the rename. GitHub redirects the old
repository and release URLs to the new location.
