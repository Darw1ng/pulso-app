# Convierte, en la Mac de GitHub y solo ahí, el proyecto de iPhone (doctores/ios/App) en el de Mac
# Catalyst. Nada de esto se sube al repo: el proyecto de iPhone queda como está.
#   ruby ../../mac/preparar.rb   (desde doctores/ios/App, después de `npx cap sync ios`)
require 'xcodeproj'
require 'fileutils'

aqui = __dir__
proyecto = Xcodeproj::Project.open('App.xcodeproj')
app = proyecto.targets.find { |t| t.name == 'App' } or abort 'no encontré el target App'

# 1. Fuera Swift Package Manager (CapApp-SPM): sus dependencias llegan por CocoaPods.
app.frameworks_build_phase.files.select(&:product_ref).each(&:remove_from_project)
app.package_product_dependencies.to_a.each(&:remove_from_project)
proyecto.root_object.package_references.to_a.each(&:remove_from_project)

# 2. Mac Catalyst con el MISMO identificador (mx.sitirt.pulso, compra universal con iPhone).
FileUtils.cp(File.join(aqui, 'AppMac.entitlements'), 'App/AppMac.entitlements')
app.build_configurations.each do |c|
  s = c.build_settings
  s['SUPPORTS_MACCATALYST'] = 'YES'
  s['SUPPORTS_MAC_DESIGNED_FOR_IPHONE_IPAD'] = 'NO'
  s['DERIVE_MACCATALYST_PRODUCT_BUNDLE_IDENTIFIER'] = 'NO'
  s['TARGETED_DEVICE_FAMILY'] = '1,2'
  s['CODE_SIGN_ENTITLEMENTS'] = 'App/AppMac.entitlements'
  # En Mac el nombre del .app es el que se ve en Aplicaciones: «Pulso.app», no «App.app». El módulo
  # se queda en App porque los storyboards lo nombran (customModule="App").
  s['PRODUCT_NAME'] = 'Pulso'
  s['PRODUCT_MODULE_NAME'] = 'App'
end
proyecto.save

# 3. Info.plist de Mac: categoría de la Mac App Store, sin exigir iPhone, iPad en cualquier orientación.
info = Xcodeproj::Plist.read_from_path('App/Info.plist')
info['LSApplicationCategoryType'] = 'public.app-category.medical'
info.delete('LSRequiresIPhoneOS')
info.delete('UIRequiredDeviceCapabilities')
info['UISupportedInterfaceOrientations~ipad'] = %w[UIInterfaceOrientationPortrait UIInterfaceOrientationPortraitUpsideDown
                                                  UIInterfaceOrientationLandscapeLeft UIInterfaceOrientationLandscapeRight]
Xcodeproj::Plist.write_to_path(info, 'App/Info.plist')

FileUtils.cp(File.join(aqui, 'Podfile'), 'Podfile')
puts 'listo: proyecto de Mac Catalyst preparado'
