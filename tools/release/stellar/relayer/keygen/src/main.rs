// Same LocalClient::generate API as upstream Relayer v1.10.0 helpers/create_key.rs.
// Generate a disposable encrypted keystore; never print private key material.
use oz_keystore::LocalClient;
fn main() {
    let dir = std::env::var("GH_OZ_KEY_DIR").expect("temporary key directory");
    let password = std::env::var("KEYSTORE_PASSPHRASE").expect("temporary passphrase");
    assert!(std::path::Path::new(&dir).is_dir());
    let file = "local-signer.json".to_string();
    let path = std::path::Path::new(&dir).join(&file);
    assert!(!path.exists(), "refusing to replace keystore");
    LocalClient::generate(dir.into(), password, Some(&file));
    assert!(path.is_file(), "keystore generation failed");
}
