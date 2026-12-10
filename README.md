# NHS digital service manual

Guidance for designing and building digital services for the NHS. Things you need to make consistent, usable services that put people first.

## Running the application locally

### Prerequisite

Install the long-term support (LTS) version of <a href="https://nodejs.org/en/">Node.js</a>, which includes npm.

### Cloning and running the application

Clone the repo: `git clone https://github.com/nhsuk/nhsuk-service-manual.git nhsuk-service-manual` and while in the project directory `cd nhsuk-service-manual`, install the required npm packages with: `npm install`.

Run the project in development mode `npm run watch` and visit <a href="http://localhost:4000">http://localhost:4000</a>.

Run automated tests locally with `npm run test`.

## Running the application via the browser with GitHub Codespaces

You can run the application in a browser by using [GitHub Codespaces](https://github.com/features/codespaces).

To do so, click the 'Code' button on GitHub, and select the 'Codespaces' tab from the popup. Next click the 'Create codespace on main' button. This will open your new codespace in a new browser tab or window.

## Release lifecycle

### Environments

#### Review

Pull request branches are automatically deployed to Heroku.

#### Staging

The staging environment is used for testing changes before they are deployed to the production environment.

- https://nhsuk-servicemanual-web-stag-uks.azurewebsites.net

#### Production

The production environment is the live NHS digital service manual website, accessible to the public.

Git tags created in [Semantic Versioning (SemVer)](https://semver.org) format `v13.15.1` can be deployed to the production environment.

(Note: Production uses an Akamai cache which results in changes not appearing immediately once deployed)

- https://service-manual.nhs.uk (with cache)
- https://nhsuk-servicemanual-web-prod-uks.azurewebsites.net (without cache)

### Preparing to release

Prepare all pull requests for release, including:

1. Update the [CHANGELOG](https://github.com/nhsuk/nhsuk-service-manual/blob/main/CHANGELOG.md) release entry, for example `## 13.15.1 – 10 December 2026`
2. Update the [package.json](https://github.com/nhsuk/nhsuk-service-manual/blob/main/package.json) and [package-lock.json](https://github.com/nhsuk/nhsuk-service-manual/blob/main/package-lock.json) versions with `npm version 13.15.1 --no-git-tag-version`

Once prepared:

1. Merge all release pull requests to the `main` branch.
2. Wait for the [Pull request workflow](https://github.com/nhsuk/nhsuk-service-manual/actions/workflows/pull-request.yml) to complete successfully.
3. Run the [App deploy workflow](https://github.com/nhsuk/nhsuk-service-manual-infra/actions/workflows/deploy-app.yml) without a release tag to deploy the latest `main` branch to the [staging environment](https://nhsuk-servicemanual-web-stag-uks.azurewebsites.net/).
4. Test the [staging environment](https://nhsuk-servicemanual-web-stag-uks.azurewebsites.net/) before releasing.

### Releasing

The service manual website is always released to the [staging environment](https://nhsuk-servicemanual-web-stag-uks.azurewebsites.net/) and optionally released to the [production environment](https://nhsuk-servicemanual-web-prod-uks.azurewebsites.net/).

Create a GitHub release to tag the `main` branch with the release version:

1. Visit the [GitHub releases page](https://github.com/nhsuk/nhsuk-service-manual/releases) and [draft a new release](https://github.com/nhsuk/nhsuk-service-manual/releases/new).
2. Enter the tag version, using the same version as in the [CHANGELOG](https://github.com/nhsuk/nhsuk-service-manual/blob/main/CHANGELOG.md) and [package.json](https://github.com/nhsuk/nhsuk-service-manual/blob/main/package.json#L3) files, prefixed with a `v`. For example `v13.15.1`.
3. The `main` branch should be preselected. Leave it as it is.
4. Enter the same tag version in the release title box. For example, `v13.15.1`.
5. Enter the [CHANGELOG](https://github.com/nhsuk/nhsuk-service-manual/blob/main/CHANGELOG.md) entry for this version's release in the release description box. You can find examples of other release descriptions on the [GitHub releases page](https://github.com/nhsuk/nhsuk-service-manual/releases).
6. Leave "This is a pre-release" unticked.
7. Leave "Create a discussion for this release" unticked.
8. Then click the Publish release button.

Once the release has been published:

1. Run the [App deploy workflow](https://github.com/nhsuk/nhsuk-service-manual-infra/actions/workflows/deploy-app.yml) in the [infrastructure and deployment repository](https://github.com/nhsuk/nhsuk-service-manual-infra) with the release tag, for example `v13.15.1`, to deploy to the [staging environment](https://nhsuk-servicemanual-web-stag-uks.azurewebsites.net/)
2. Approve the production stage of the [App deploy workflow](https://github.com/nhsuk/nhsuk-service-manual-infra/actions/workflows/deploy-app.yml) to deploy to the [production environment](https://nhsuk-servicemanual-web-prod-uks.azurewebsites.net/).
3. Test the [production environment](https://nhsuk-servicemanual-web-prod-uks.azurewebsites.net/) then flush the Akamai cache for any changed pages to appear on https://service-manual.nhs.uk.

### Code analysis

Code analysis results can be found in [SonarQube](https://sonarcloud.io/project/overview?id=nhsuk-service-manual).

## Get in touch

The NHS digital service manual is maintained by NHS England. [Email the service manual team](mailto:england.service-manual@nhs.net), open a [GitHub issue](https://github.com/nhsuk/nhsuk-service-manual/issues/new) or get in touch on the [NHS digital service manual Slack workspace](https://service-manual.nhs.uk/slack).

## Licence

The codebase is released under the MIT Licence, unless stated otherwise. This covers both the codebase and any sample code in the documentation. The documentation is © Crown copyright and available under the terms of the Open Government 3.0 licence.
