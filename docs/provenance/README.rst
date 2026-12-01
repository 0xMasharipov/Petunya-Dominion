Preserved signed source record
==============================

.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov

This record covers committed snapshot
``60edb97db96a8b5afe3b2648bff5124598c6f6d7``, including the README and policy
introduced in that commit. It does not cover later changes just because this
record is stored alongside them.

* `Source-origin record <60edb97/source-origin.json>`_
* `SPDX 2.3 inventory <60edb97/source-inventory.spdx.json>`_
* `GitHub/Sigstore verification bundle <60edb97/source-origin.sigstore.json>`_
* `Verification index and digests <index.json>`_
* `Successful signing run <https://github.com/0xMasharipov/Petunya_Wars/actions/runs/46635638789>`_

Both JSON records were successfully verified with GitHub CLI against the official
repository and the provenance workflow identity. The inventory was also validated
against the official SPDX 2.3 schema. Reproduce the signature checks from the
repository root::

   gh attestation verify docs/provenance/60edb97/source-origin.json --repo 0xMasharipov/Petunya_Wars --bundle docs/provenance/60edb97/source-origin.sigstore.json --signer-workflow 0xMasharipov/Petunya_Wars/.github/workflows/provenance.yml
   gh attestation verify docs/provenance/60edb97/source-inventory.spdx.json --repo 0xMasharipov/Petunya_Wars --bundle docs/provenance/60edb97/source-origin.sigstore.json --signer-workflow 0xMasharipov/Petunya_Wars/.github/workflows/provenance.yml

A copied JSON verification result is not itself a trusted signature. Use the
bundle and verify the expected identity and commit. The signed snapshot records
repository/workflow origin and byte integrity; legal authorship, rights ownership,
registration, safety, and the original build of v0.3.0 are outside that claim.
See `the complete verification guide <../AUTHORSHIP.rst>`_.
