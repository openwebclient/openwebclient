# Clean-Room Provenance and Author Attestation

- **Repository:** `openwebclient/openwebclient`
- **Author:** Bradley Awodu (`@bbcawodu`)
- **Attestation Date:** `2027-01-01`
- **License:** MIT

## 1. Author Clean-Room Attestation

I, Bradley Awodu (`@bbcawodu`), attest that all original source code, Custom Elements (`sbc-*`), package architecture, playback drivers, input managers, tests, and documentation in this repository were conceived, designed, and authored independently by me using clean-room engineering practices. No proprietary source code, internal design documents, trade secrets, or non-public implementations belonging to any current or former employer, client, or third party were referenced, copied, or adapted.

## 2. Personal Hardware and Off-Duty Time Declaration

All work in this repository was performed exclusively on personally owned hardware, using personal accounts, personal software licenses, and personal network infrastructure, entirely during off-duty personal time. No corporate-issued laptops, workstations, cloud accounts, repositories, internal networks, or paid work hours of any current or former employer, client, or third party were used at any stage of development, testing, or publication.

## 3. Public-Specification Methodology

Every technical capability in `openwebclient` is derived strictly from publicly available standards, open specifications, and documented public APIs, including:

- **W3C Web Components & Browser APIs:** W3C Custom Elements, Shadow DOM, Constructable Stylesheets, WHATWG DOM/Fetch, Gamepad API, and Pointer/Keyboard event standards.
- **Web Media & DRM Standards:** W3C HTML5 `<video>`/`<audio>`, Media Source Extensions (MSE), and Encrypted Media Extensions (EME).
- **Streaming & Subtitle Specifications:** IETF HLS (RFC 8216), ISO/IEC 23009-1 MPEG-DASH, WebVTT, and public ASS/SSA subtitle formatting specifications.
- **Public Backend Contracts:** Publicly documented Jellyfin REST/OpenAPI specifications and generic, vendor-neutral media-backend adapters.

All components and drivers were implemented from scratch against these public specifications and verified using synthetic test harnesses.

## 4. Zero Confidential Information Statement

This repository contains zero confidential, proprietary, or restricted information of any current or former employer, client, or third party. All sample catalogs, device profiles, mock backends, and test fixtures are synthetic and vendor-neutral. No internal endpoints, credentials, customer data, or non-public business logic exist anywhere in the commit history or working tree.

## 5. Dependency and License Provenance

All third-party runtime and development dependencies are resolved exclusively from the public npm registry under permissive open-source licenses compatible with this repository's MIT license. Granular `@openwebclient/*` workspace packages are structured with explicit exports and clean dependency boundaries, requiring no private registries to build or verify.

## 6. CI Hygiene Verification

Every change in this repository is gated by automated local and continuous-integration checks, including strict TypeScript compilation, RFC-001 governance linting (`lint`, `quality:check`), context verification (`context:check`), coverage-gated unit and DOM tests, TV/container performance benchmarks, and publish-safety audits.

## 7. Developer Certificate of Origin (DCO 1.1)

By contributing to this repository, the author certifies under the Developer Certificate of Origin, Version 1.1 (`https://developercertificate.org/`):

1. The contribution was created in whole or in part by me and I have the right to submit it under the open-source license indicated in the file.
2. The contribution is based upon previous work that, to the best of my knowledge, is covered under an appropriate open-source license and I have the right under that license to submit that work with modifications.
3. The contribution was provided directly to me by some other person who certified (1) or (2), and I have not modified it.
4. I understand and agree that this project and the contribution are public and that a record of the contribution is maintained indefinitely.

## 8. Non-Affiliation Notice

This repository is an independent personal open-source project. It is not endorsed by, sponsored by, or affiliated with any current or former employer, client, or third party, nor with any media server project, streaming service, or device manufacturer.
