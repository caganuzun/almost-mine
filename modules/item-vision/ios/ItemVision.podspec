Pod::Spec.new do |s|
  s.name           = 'ItemVision'
  s.version        = '1.0.0'
  s.summary        = 'On-device guess of what product is in a photo (Vision + Apple Foundation Models).'
  s.description    = s.summary
  s.license        = 'UNLICENSED'
  s.author         = 'Almost Mine'
  s.homepage       = 'https://github.com/caganuzun/almost-mine'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = '**/*.{h,m,swift}'
end
