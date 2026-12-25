# Subscription import for Brig on Android

[Русский](README.md) · [Google Play](https://play.google.com/store/apps/details?id=io.brig.client&referrer=utm_source%3Dgithub%26utm_medium%3Dreadme%26utm_campaign%3Dbrig_android) · [Provider resources](https://getbrig.app/?utm_source=github&utm_medium=readme&utm_campaign=brig_android#providers)

Add an **Open in Brig** button to a subscriber's account page. Brig displays the provider's domain before downloading the subscription. The user confirms the import and starts the connection separately

## Try the button

Download [examples/index.html](examples/index.html) and open the file in a browser on Android with Brig installed. Tap the button, check that the [confirmation screen](examples/confirm.png) displays `sub.example.invalid` and cancel. The demo uses a fictional address. To test a complete import, use a test subscription from your service

### Add a button to your site

```html
<a id="brig" hidden rel="noreferrer">Open in Brig</a>
<script src="./examples/brig-link.js"></script>
<script>
  const url = 'https://sub.example.invalid/sub/demo?plan=a+b&label=one%2Ftwo'
  const button = document.getElementById('brig')
  button.href = brigImportLink(url, 'https://sub.example.invalid')
  button.hidden = false
</script>
```

Supply the current subscriber's URL from your authenticated page. Set the trusted provider origin in your configuration. Include any nonstandard port and omit the trailing slash. [The helper](examples/brig-link.js) accepts canonical HTTPS URLs with DNS names. On invalid input it throws a `TypeError` and the button stays hidden

In other languages, encode the complete HTTPS URL once as a URI component and prepend `brig://import/`. Keep the original query string intact. Duplicate keys, literal plus signs and escapes such as `%2F` can be part of a signature. The URL `https://example.com/sub/demo` becomes

```text
brig://import/https%3A%2F%2Fexample.com%2Fsub%2Fdemo
```

Offer a way to copy the original HTTPS URL into Brig if the browser cannot launch the app

> Treat subscription URLs as credentials. Keep them out of logs, analytics, install links, URL shorteners and public issues. Other apps can register the same custom scheme. Verify the app and provider domain before confirming an import

## Remnawave v1

Run the following command at the repository root with Node.js 22 or newer. It reads an exported configuration and writes a **new file** locally

```sh
node remnawave/add-brig.cjs multiapp.json multiapp-with-brig.json
```

[The script](remnawave/add-brig.cjs) appends a non-featured Android entry. It stops if Brig is already present, the icon key conflicts or the output file exists. To apply the changes manually, append [the app object](remnawave/brig.android.json) to `platforms.android.apps` and store [the SVG](remnawave/Brig.svg) as a string at `svgLibrary.Brig`

Leave `brig://import/{{SUBSCRIPTION_LINK}}` intact for the subscription page to expand. The Play link includes a fixed source tag. Preview the new configuration on a test page and check the icon, translations and both buttons. Keep the original export for rollback

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Brig does not open | Install `io.brig.client` on Android and tap the button in a browser |
| Brig rejects the URL | Use a direct HTTPS URL on a public host without embedded credentials. Brig does not follow redirects |
| The server list is empty | Check the response without browser cookies. Brig 1.1.1 supports a subset of Xray JSON and lists of VLESS and Hysteria 2 entries, including Base64 lists. Keep the response within 2 MiB and 128 servers |

Run `node --test` to check the links and template offline without installing dependencies

For help, email [support@getbrig.app](mailto:support@getbrig.app) with the Android, Brig and subscription page versions. Replace real URLs and keys with fictional values
