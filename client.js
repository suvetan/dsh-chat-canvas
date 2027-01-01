// @suvetan/dsh-chat-canvas —— 浏览器半边：设置页「会话画布」。
// 读写 Host 的 volatile Config（壁纸、遮罩、字体颜色、文字底板），保存后通过 /chat-canvas/theme.css 即时生效。
window.__ModuleLoader__.load({
  id: '@suvetan/dsh-chat-canvas',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useRef, useState } = React
    let createPortal = null
    try {
      const rd = require('react-dom')
      if (rd && typeof rd.createPortal === 'function') createPortal = rd.createPortal
    } catch {}

    const NS = 'chatCanvasSettings'
    const ENTRY_ID = '@suvetan/dsh-chat-canvas:host'

    const DEFAULTS = {
      textPrimary: '#0F1115',
      textSecondary: '#61666B',
      linkColor: '#4176E6',
      textOnColor: '#FFFFFF',
      wallpaperImage: '',
      wallpaperSource: '',
      wallpaperMedia: '',
      wallpaperVideo: '',
      wallpaperVideoScale: 1,
      wallpaperVideoRotation: 0,
      wallpaperVideoOffsetX: 0,
      wallpaperVideoOffsetY: 0,
      wallpaperVideoBackdropFrame: true,
      wallpaperVideoBackdropColor: '#000000',
      splashImage: '',
      splashSource: '',
      splashOffsetX: 0,
      splashOffsetY: 0,
      splashScale: 1,
      splashRotation: 0,
      splashBlurBase: false,
      splashBlurImage: '',
      splashOnEnter: true,
      wallpaperOffsetX: 0,
      wallpaperOffsetY: 0,
      wallpaperScale: 1,
      wallpaperRotation: 0,
      wallpaperBlurBase: false,
      wallpaperBlurImage: '',
      maskTopEnabled: true,
      maskColor: '#ffffff',
      maskColorDark: '#000000',
      uiBg: '',
      uiCard: '',
      uiBorder: '',
      uiHover: '',
      uiSelected: '',
      maskIntensity: 0.6,
      maskExtent: 96,
      wallpaperOn: true,
      assistantCardEnabled: true,
      assistantCardOpacity: 0.82,
      assistantCardColor: '#FFFFFF',
      assistantCardPaddingScale: 1,
      composerOpacity: 0.82,
    }

    // 字体颜色分为四组：主要、次要、链接、反色。
    // 所有文字都由这四项控制，不再有单独的界面文字或语义文字颜色。
    const COLOR_FIELDS = ['textPrimary', 'textSecondary', 'linkColor', 'textOnColor']
    const SECTIONS = [
      ['image', 'navImage'],
      ['card', 'navCard'],
      ['colors', 'navColors'],
      ['mask', 'navMask'],
    ]

    const ALL_FIELDS = [
      ...COLOR_FIELDS,
      'wallpaperImage',
      'wallpaperSource',
      'wallpaperMedia',
      'wallpaperVideo',
      'wallpaperVideoScale',
      'wallpaperVideoRotation',
      'wallpaperVideoOffsetX',
      'wallpaperVideoOffsetY',
      'wallpaperVideoBackdropFrame',
      'wallpaperVideoBackdropColor',
      'splashImage',
      'splashSource',
      'splashOffsetX',
      'splashOffsetY',
      'splashScale',
      'splashRotation',
      'splashBlurBase',
      'splashBlurImage',
      'splashOnEnter',
      'wallpaperOffsetX',
      'wallpaperOffsetY',
      'wallpaperScale',
      'wallpaperRotation',
      'wallpaperBlurBase',
      'wallpaperBlurImage',
      'maskTopEnabled',
      'maskColor',
      'maskColorDark',
      'uiBg',
      'uiCard',
      'uiBorder',
      'uiHover',
      'uiSelected',
      'maskIntensity',
      'maskExtent',
      'wallpaperOn',
      'assistantCardEnabled',
      'assistantCardOpacity',
      'assistantCardColor',
      'assistantCardPaddingScale',
      'composerOpacity',
    ]

    const SPLASH_FIELDS = [
      'splashImage',
      'splashSource',
      'splashOffsetX',
      'splashOffsetY',
      'splashScale',
      'splashRotation',
      'splashBlurBase',
      'splashBlurImage',
    ]

    const zh = {
      title: '会话画布',
      help: "插件简介",
      helpTitle: "会话画布简介",
      helpIntro: "本插件用于调整 DSH 的大部分界面外观，主要面向移动端。一般会话使用聊天壁纸即可；新会话界面的输入框位于正中，如果聊天壁纸在该页面观感不佳，可以另外设置开屏壁纸。",
      helpWallpaper: "壁纸设置：分别设置聊天壁纸和开屏壁纸；聊天壁纸支持图片或视频，开屏壁纸支持图片，均可调整缩放、旋转、位置和模糊底。",
      helpCard: "文字底板：当壁纸颜色影响会话文字阅读时，可为回答、思考、用户消息等文字区域添加底板。",
      helpColors: "颜色设置：调整字体颜色，以及界面底色、卡片底、边框、悬停底和选中底。",
      helpDisplay: "显示设置：设置顶栏壁纸、顶部遮罩，以及插件效果总开关。",
      helpFooter: "每项可单独重置，修改保存后生效；关闭总开关或插件后恢复 DSH 原生外观。",
      helpClose: "关闭",
      navLabel: '设置分类',
      navColors: '颜色设置',
      navImage: '壁纸设置',
      navCard: '文字底板',
      navMask: '显示设置',
      colorsTitle: '颜色设置',
      fontColorsHint: "控制 DSH 内的文字颜色。",
      colorTabText: '字体颜色',
      colorTabPage: '页面颜色',
      imageTitle: '壁纸设置',
      imageHint: "聊天壁纸用于聊天会话界面，显示在消息内容后方。",
      wallpaperTabMain: '聊天壁纸',
      wallpaperTabSplash: '开屏壁纸',
      wallpaperMain: '聊天壁纸',
      insertMainWallpaper: '上传聊天壁纸',
      wallpaperVideo: '壁纸视频',
      noVideo: '未选择视频',
      insertVideo: '插入视频',
      removeVideo: '移除视频',
      videoPreview: '视频预览',
      videoHint: 'MP4 / WebM，上限 1GB；静音循环，未铺满处用模糊帧或纯色垫底。',
      videoGestureHint: '单指拖动、双指缩放旋转，或用下方滑条；调整后保存生效。',
      videoRotation: '角度',
      videoScale: '大小',
      videoBackdropFrame: '视频帧垫底',
      videoBackdropFrameHint: '截取视频帧并模糊，垫在未铺满处。',
      videoBackdropColor: '纯色底',
      videoBackdropColorHint: '没有视频帧时露出的底色。',
      videoUnsupported: '只支持 MP4 / WebM 视频',
      videoUploaded: '视频已上传，保存后生效。',
      videoFailed: '视频上传失败，请重试。',
      wallpaperImage: '当前底图',
      noWallpaper: '未选择聊天壁纸',
      insertWallpaper: '插入壁纸',
      uploading: '上传中…',
      removeWallpaper: '移除',
      imageUploaded: '图片已上传，保存后生效。',
      imageSaved: '图片已插入并生效。',
      imageSavedFailed: '图片已上传，但保存失败，请在侧栏点“保存”重试。',
      imageFailed: '图片上传失败，请重试。',
      imageBlurFailed: '图片已上传，但模糊底生成失败；可重新调整后再试。',
      imagePreview: '导入预览',
      previewHint: '拖动、双指缩放旋转，或用滑条；保存后生效。',
      staticPreviewHint: '当前壁纸；点“重新调整”继续修改。',
      guideHint: '方框是主要视觉区，不参与裁图。',
      mainVisualArea: '主要视觉区',
      zoom: '缩放',
      rotate: '旋转 90°',
      resetTransform: '重置变换',
      adjustSource: '重新调整',
      applyImage: '确认并保存',
      cancel: '取消',
      imageLoadFailed: '图片读取失败，换一张试试。',
      blurBase: '壁纸模糊打底',
      blurBaseHint: "壁纸本身未覆盖满界面时建议开启，用模糊后的壁纸填补空白。",
      blurring: '生成模糊底中…',
      blurReady: '模糊底已生成，保存后生效。',
      blurFailed: '模糊底生成失败，请重试。',
      splashTitle: '开屏壁纸',
      splashHint: "开屏壁纸默认在进入 DSH 和新建会话时全屏显示，点击即可进入；也用作新建会话页的背景图。",
      splashImage: '开屏壁纸',
      splashEmpty: '未设置（使用系统默认）',
      splashUpload: '上传开屏壁纸',
      splashUploading: '上传中…',
      splashRemove: '移除',
      splashSaved: "开屏壁纸已保存。",
      splashFailed: "开屏壁纸上传失败，请重试。",
      splashPreview: '开屏预览',
      splashStaticPreviewHint: "当前开屏壁纸；点“重新调整”继续修改。",
      splashInheritHint: "尚未单独调整；点“重新调整”会从聊天壁纸的当前参数开始。",
      splashBlurBase: '开屏壁纸模糊底',
      splashBlurBaseHint: "开屏壁纸本身未覆盖满界面时建议开启，用模糊后的壁纸填补空白。",
      splashOnEnter: '进入或新建会话时弹出',
      splashOnEnterHint: "开启后，进入 DSH 和新建会话时都会全屏显示开屏壁纸；关闭后两处都不再弹出，壁纸仍作为新会话页背景。",
      splashEnter: '点击进入',
      maskTitle: "顶栏与遮罩",
      maskHint: "只作用于顶栏。",
      uiPaletteTitle: '页面颜色',
      uiPaletteHint: "控制 DSH 内的界面底色、卡片、边框、悬停和选中颜色。",
      uiTierBg: '界面底色',
      uiTierBgHint: '弹窗、设置页、侧栏等背景。',
      uiTierCard: '卡片底',
      uiTierCardHint: '卡片、设置项等背景。',
      uiTierBorder: '边框/分隔线',
      uiTierBorderHint: '描边和分隔线。',
      uiTierHover: '悬停底',
      uiTierHoverHint: '按钮、菜单、列表悬停。',
      uiTierSelected: '选中底',
      uiTierSelectedHint: '选中项、当前分类。',
      maskTopEnabled: "顶栏显示壁纸",
      maskTopEnabledHint: "开启后顶栏显示壁纸，并叠加下方遮罩；关闭后顶栏使用纯色。",
      maskColor: '遮罩颜色',
      maskIntensity: '遮罩强度',
      maskIntensityHint: '0 到 100%，越高越不透明。',
      maskExtent: '渐隐范围',
      maskExtentHint: '顶部向下渐隐的像素数。',
      textPrimary: '主要文字',
      textPrimaryHint: "会话正文、标题、用户消息，以及设置页、侧栏等界面的主要文字。",
      textSecondary: '次要文字',
      textSecondaryHint: "思考过程、说明、时间、占位，以及设置页、侧栏等界面的次要文字。",
      linkColor: '链接与蓝色界面',
      linkColorHint: "链接、引用、选中图标，以及发送键、选中标签、焦点环等蓝色界面元素。",
      textOnColor: '反色文字',
      textOnColorHint: "主按钮、徽标和彩色底上的文字。",
      wallpaperOn: '插件效果启用',
      wallpaperOnHint: '关闭后壁纸、遮罩、文字底板、配色和开屏效果全部停用，恢复 DSH 原生外观；配置保留。',
      assistantCardTitle: "文字底板",
      assistantCardHint: "当壁纸颜色导致会话文字不易看清时，可以调整文字底板，让文字更清楚；diff、JSON 和代码高亮保留原有配色。",
      assistantCardEnabled: "显示文字底板",
      assistantCardEnabledHint: "关闭后，文字区域使用界面底色。",
      assistantCardOpacity: '不透明度',
      assistantCardOpacityHint: "控制文字底板的不透明度；0 到 100%，数值越高越能遮住壁纸。",
      assistantCardPaddingScale: '上下间距',
      assistantCardPaddingScaleHint: "控制文字底板上下两侧的高度；0 到 200%，数值越大越宽松，并随字号自动缩放。",
      assistantCardColor: '底板颜色',
      assistantCardColorHint: "文字底板的默认颜色。",
      composerOpacity: '输入框不透明度',
      composerOpacityHint: "调整输入框的不透明度；底色跟随上方“文字底板”的颜色（关闭“文字底板”时使用界面底色）。",
      cardPreviewTitle: '回答预览',
      cardPreviewText: '回答文字压在底板上',
      reasoningPreviewTitle: '过程预览',
      reasoningPreviewText: '思考与运行命令共用这块底板',
      userPreviewTitle: '你的消息预览',
      userPreviewText: '你发出的消息也使用同一块底板',
      cardPreviewLabel: "文字底板预览",
      cardPreviewHint: '在当前壁纸（或示例背景）上预览，只显示文字底板效果。',
      textPreviewTitle: '字体颜色预览',
      textPreviewUser: '帮我把这份文档的要点整理出来',
      textPreviewLink: '查看文件',
      textPreviewSend: '发送',
      fontPreviewStatus: '已完成，用时 12 秒',
      fontPreviewReply: '已整理完成，共 3 条要点，点击下方链接查看。',
      fontPreviewPlaceholder: '发送消息或创建任务',
      pagePreviewTitle: '页面颜色预览',
      pagePreviewMockTitle: '设置',
      pagePreviewTabAgent: 'Agent 预设',
      pagePreviewTabRemote: '远程连接',
      pagePreviewTabCanvas: '会话画布',
      pagePreviewHint: '说明文字与分组标签',
      pagePreviewCard: '卡片与输入框',
      pagePreviewSelected: '选中项',
      pagePreviewButton: '主按钮',
      colorPreviewHint: '在当前壁纸（或示例背景）上预览，颜色实时生效。',
      save: '保存',
      saving: '保存中…',
      reset: '恢复默认',
      saved: '已保存。',
      savedApplied: '已保存并生效。',
      savedRefreshFailed: '已保存，但自动应用失败；请刷新页面。',
      pickerDone: '完成',
      resetDone: '已恢复默认。',
      resetItem: '重置',
      resetItemDone: '该项已恢复默认。',
      resetConfirmTitle: '确认重置',
      resetConfirmItem: '确定把这一项恢复默认吗？当前值会被覆盖。',
      resetConfirmAll: '确定恢复所有默认设置吗？当前自定义配置都会恢复默认，壁纸文件本身会保留；此操作无法撤销。',
      resetConfirmAction: '确认重置',
      reload: '刷新页面',
      failed: '保存失败，请重试。',
      loading: '正在读取设置…',
      unavailable: '当前无法读取该插件的设置。',
      readOnly: '该部署的设置是只读的。',
    }

    const en = {
      title: 'Chat Canvas',
      help: "Plugin introduction",
      helpTitle: "About Chat Canvas",
      helpIntro: "Chat Canvas adjusts most of the DSH interface appearance and is designed primarily for mobile. For regular conversations, the chat wallpaper is usually enough. The new-session page has a centered input box; if the chat wallpaper looks poor there, set a separate splash wallpaper.",
      helpWallpaper: "Wallpaper settings: set the chat wallpaper and splash wallpaper separately. The chat wallpaper supports images or video, and the splash wallpaper supports images; both can be scaled, rotated, positioned, and given a blurred base.",
      helpCard: "Text background: when wallpaper colors make conversation text hard to read, add a background to replies, reasoning, user messages, and other text areas.",
      helpColors: "Colors: adjust text colors and the UI background, card, border, hover, and selected colors.",
      helpDisplay: "Display settings: set the header wallpaper, top mask, and the Plugin effects master switch.",
      helpFooter: "Each item can be reset separately. Changes take effect after saving; turning off the master switch or the plugin restores the native DSH appearance.",
      helpClose: "Close",
      navLabel: 'Settings sections',
      navColors: 'Colors',
      navImage: 'Wallpaper settings',
      navCard: 'Text cards',
      navMask: 'Display settings',
      colorsTitle: 'Colors',
      fontColorsHint: "Controls text colors across DSH.",
      colorTabText: 'Text colors',
      colorTabPage: 'Page colors',
      imageTitle: 'Wallpaper settings',
      imageHint: "The chat wallpaper is the background image for the chat interface, shown behind messages.",
      wallpaperTabMain: 'Chat wallpaper',
      wallpaperTabSplash: 'Splash wallpaper',
      wallpaperMain: 'Chat wallpaper',
      insertMainWallpaper: 'Upload chat wallpaper',
      wallpaperVideo: 'Wallpaper video',
      noVideo: 'No video selected',
      insertVideo: 'Insert video',
      removeVideo: 'Remove video',
      videoPreview: 'Video preview',
      videoHint: 'MP4 / WebM, up to 1GB; plays muted and loops; uncovered areas use a blurred frame or solid color.',
      videoGestureHint: 'Drag, pinch to zoom/rotate, or use the sliders; save to apply.',
      videoRotation: 'Angle',
      videoScale: 'Size',
      videoBackdropFrame: 'Video frame backdrop',
      videoBackdropFrameHint: 'Captures and blurs one video frame as the backdrop.',
      videoBackdropColor: 'Solid backdrop',
      videoBackdropColorHint: 'Shown where the video frame backdrop is unavailable or off.',
      videoUnsupported: 'Only MP4 / WebM videos are supported',
      videoUploaded: 'Video uploaded. Save to apply.',
      videoFailed: 'Could not upload the video. Try again.',
      wallpaperImage: 'Current image',
      noWallpaper: 'No chat wallpaper selected',
      insertWallpaper: 'Insert wallpaper',
      uploading: 'Uploading…',
      removeWallpaper: 'Remove',
      imageUploaded: 'Image uploaded. Save to apply.',
      imageSaved: 'Image inserted and applied.',
      imageSavedFailed: 'The image was uploaded, but saving failed. Tap Save in the sidebar to retry.',
      imageFailed: 'Could not upload the image. Try again.',
      imageBlurFailed: 'The image was uploaded, but the blurred base failed. Re-adjust and try again.',
      imagePreview: 'Import preview',
      previewHint: 'Drag, pinch to zoom/rotate, or use the sliders; save to apply.',
      staticPreviewHint: 'The wallpaper in effect; tap Re-adjust to change it.',
      guideHint: 'The box marks the main visual area; it is not part of the crop.',
      mainVisualArea: 'Main visual area',
      zoom: 'Zoom',
      rotate: 'Rotate 90°',
      resetTransform: 'Reset transform',
      adjustSource: 'Re-adjust',
      applyImage: 'Apply & save',
      cancel: 'Cancel',
      imageLoadFailed: 'Could not read the image. Try another one.',
      blurBase: 'Blurred wallpaper base',
      blurBaseHint: "Recommended when the wallpaper does not cover the full interface; blurred copies fill the empty areas.",
      blurring: 'Generating blurred base…',
      blurReady: 'Blurred base generated. Save to apply.',
      blurFailed: 'Could not generate the blurred base. Try again.',
      splashTitle: 'Splash wallpaper',
      splashHint: "By default, shown full-screen when entering DSH and when starting a new session; tap to enter. Also used as the new-session background.",
      splashImage: 'Splash wallpaper',
      splashEmpty: 'Not set (system default)',
      splashUpload: 'Upload splash wallpaper',
      splashUploading: 'Uploading…',
      splashRemove: 'Remove',
      splashSaved: "Splash wallpaper saved.",
      splashFailed: "Could not upload the splash wallpaper. Try again.",
      splashPreview: 'Splash preview',
      splashStaticPreviewHint: "Current splash wallpaper; tap Re-adjust to change it.",
      splashInheritHint: "Not adjusted separately yet; tap Re-adjust to start from the chat wallpaper's current settings.",
      splashBlurBase: 'Splash wallpaper blurred base',
      splashBlurBaseHint: "Recommended when the splash wallpaper does not cover the full interface; blurred copies fill the empty areas.",
      splashOnEnter: 'Show on entry or new session',
      splashOnEnterHint: "When on, the splash wallpaper appears full-screen when entering DSH and when starting a new session; when off, neither shows it, while the wallpaper still serves as the new-session page background.",
      splashEnter: 'Tap to enter',
      maskTitle: "Header & mask",
      maskHint: "Applies only to the header.",
      uiPaletteTitle: 'Page colors',
      uiPaletteHint: "Controls the UI background, card, border, hover, and selected colors.",
      uiTierBg: 'UI background',
      uiTierBgHint: 'Dialogs, settings, and sidebar backgrounds.',
      uiTierCard: 'Card surface',
      uiTierCardHint: 'Cards and settings surfaces.',
      uiTierBorder: 'Border / divider',
      uiTierBorderHint: 'Strokes and dividers.',
      uiTierHover: 'Hover fill',
      uiTierHoverHint: 'Button, menu, and list hover.',
      uiTierSelected: 'Selected fill',
      uiTierSelectedHint: 'Selected items and active category.',
      maskTopEnabled: "Show wallpaper in header",
      maskTopEnabledHint: "On shows the wallpaper in the header with the mask below; off uses a solid header color.",
      maskColor: 'Mask color',
      maskIntensity: 'Mask intensity',
      maskIntensityHint: '0 to 100%; higher is more opaque.',
      maskExtent: 'Fade extent',
      maskExtentHint: 'Pixels fading down from the top edge.',
      textPrimary: 'Primary text',
      textPrimaryHint: "Conversation body, headings, your messages, and primary text in settings, sidebar, and other UI.",
      textSecondary: 'Secondary text',
      textSecondaryHint: "Reasoning, process details, timestamps, placeholders, and secondary text in settings, sidebar, and other UI.",
      linkColor: 'Link & blue UI',
      linkColorHint: "Links, references, selected icons, and blue UI elements such as the send button, selected tabs, and focus rings.",
      textOnColor: 'On-color text',
      textOnColorHint: "Text on primary buttons, badges, and colored surfaces.",
      wallpaperOn: 'Plugin effects',
      wallpaperOnHint: 'Off disables wallpaper, mask, text background, colors, and splash effects and restores the native DSH appearance; settings are kept.',
      assistantCardTitle: "Text background",
      assistantCardHint: "When wallpaper colors make conversation text hard to read, adjust the text background for clearer text; diffs, JSON, and code highlighting keep their own colors.",
      assistantCardEnabled: "Show text background",
      assistantCardEnabledHint: "Off uses the UI background for text areas.",
      assistantCardOpacity: 'Opacity',
      assistantCardOpacityHint: "Controls the opacity of the text background; 0 to 100%, higher covers more wallpaper.",
      assistantCardPaddingScale: 'Vertical spacing',
      assistantCardPaddingScaleHint: "Controls the top and bottom height of the text background; 0 to 200%, higher adds more space and scales with the font size.",
      assistantCardColor: 'Background color',
      assistantCardColorHint: "Default color of the text background.",
      composerOpacity: 'Composer opacity',
      composerOpacityHint: "Adjusts the composer's opacity; its background follows Text background above (falls back to the UI background when Text background is off).",
      cardPreviewTitle: 'Reply preview',
      cardPreviewText: 'Reply text sits on the background',
      reasoningPreviewTitle: 'Process preview',
      reasoningPreviewText: 'Reasoning and run commands share this background',
      userPreviewTitle: 'Your message preview',
      userPreviewText: 'Your own messages use the same background',
      cardPreviewLabel: "Text background preview",
      cardPreviewHint: 'Previewed over the current wallpaper (or a sample background); previews only the text background.',
      textPreviewTitle: 'Font color preview',
      textPreviewUser: 'Extract the key points from this document',
      textPreviewLink: 'View file',
      textPreviewSend: 'Send',
      fontPreviewStatus: 'Done in 12s',
      fontPreviewReply: 'Done. Three key points are ready; use the link below to open the file.',
      fontPreviewPlaceholder: 'Message or create a task',
      pagePreviewTitle: 'Page color preview',
      pagePreviewMockTitle: 'Settings',
      pagePreviewTabAgent: 'Agent presets',
      pagePreviewTabRemote: 'Remote',
      pagePreviewTabCanvas: 'Chat Canvas',
      pagePreviewHint: 'Hints and group labels',
      pagePreviewCard: 'Card and input',
      pagePreviewSelected: 'Selected item',
      pagePreviewButton: 'Primary button',
      colorPreviewHint: 'Previewed over the current wallpaper (or a sample background); colors update live.',
      save: 'Save',
      saving: 'Saving…',
      reset: 'Reset to defaults',
      saved: 'Saved.',
      savedApplied: 'Saved and applied.',
      savedRefreshFailed: 'Saved, but could not apply automatically. Reload the page.',
      pickerDone: 'Done',
      resetDone: 'Defaults restored.',
      resetItem: 'Reset',
      resetItemDone: 'Item reset to default.',
      resetConfirmTitle: 'Confirm reset',
      resetConfirmItem: 'Reset this item to its default? The current value will be replaced.',
      resetConfirmAll: 'Reset all custom settings to defaults? Every custom setting is cleared, while wallpaper files stay on disk. This cannot be undone.',
      resetConfirmAction: 'Reset',
      reload: 'Reload page',
      failed: 'Could not save. Try again.',
      loading: 'Loading settings…',
      unavailable: 'Settings for this plugin are unavailable.',
      readOnly: 'Settings are read-only in this deployment.',
    }

    const CSS = `
.ba-theme-settings,.ba-color-picker,.ba-info-dialog{--ba-bg:#ffffff;--ba-ink:#000000;--ba-muted:#555555;--ba-line:#cfd4da;--ba-line-strong:#9aa3ad;--ba-field:#ffffff;--ba-surface:#f5f6f8;--ba-accent:#111111;--ba-accent-ink:#ffffff;--ba-danger:#b00020}
body[data-ds-dark-theme] .ba-theme-settings,body[data-ds-dark-theme] .ba-color-picker,body[data-ds-dark-theme] .ba-info-dialog{--ba-bg:#000000;--ba-ink:#ffffff;--ba-muted:#b8b8b8;--ba-line:#3a3a3a;--ba-line-strong:#777777;--ba-field:#000000;--ba-surface:#101010;--ba-accent:#ffffff;--ba-accent-ink:#000000;--ba-danger:#ff8a8a}
.ba-theme-settings{display:flex;flex-direction:column;gap:12px;max-width:900px;box-sizing:border-box;padding:10px;border-radius:12px;background:var(--ba-bg);color:var(--ba-ink);font-size:12px}
.ba-theme-settings__title{margin:0;font-size:14px;line-height:20px;font-weight:500}
.ba-theme-settings__title-row{display:flex;align-items:center;gap:6px}
.ba-theme-settings__help{display:inline-flex;align-items:center;justify-content:center;flex:none;width:18px;height:18px;padding:0;border:1px solid var(--ba-line-strong);border-radius:50%;background:transparent;color:var(--ba-muted);font:inherit;font-size:11px;line-height:1;cursor:pointer}
.ba-theme-settings__help:hover{background:var(--ba-surface);color:var(--ba-ink)}
.ba-theme-settings__intro{margin:2px 0 0;color:var(--ba-muted);font-size:11px;line-height:16px}
.ba-theme-settings__layout{display:grid;grid-template-columns:132px minmax(0,1fr);gap:10px;align-items:start}
.ba-theme-settings__nav{position:sticky;top:8px;display:flex;flex-direction:column;gap:8px;min-width:0}
.ba-theme-settings__nav-list{display:flex;flex-direction:column;gap:2px}
.ba-theme-settings__nav-children{display:flex;flex-direction:row;flex-wrap:wrap;gap:2px}
.ba-theme-settings__nav-item{display:block;width:auto;align-self:flex-start;box-sizing:border-box;padding:5px 7px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--ba-ink);font:inherit;font-size:12px;line-height:18px;text-align:left;cursor:pointer}
.ba-theme-settings__nav-item:hover{background:var(--ba-surface)}
.ba-theme-settings__nav-item--active{border-color:var(--ba-line-strong);background:var(--ba-surface);font-weight:500}
.ba-theme-settings__nav-actions{display:flex;flex-direction:column;gap:6px}
.ba-theme-settings__nav-actions .ba-theme-settings__btn{width:100%;box-sizing:border-box}
.ba-theme-settings__content{min-width:0;display:flex;flex-direction:column;gap:12px;scroll-margin-top:8px}
@media (max-width:640px){
.ba-theme-settings__layout{display:flex;flex-direction:column;gap:10px}
.ba-theme-settings__nav{position:sticky;top:0;z-index:2;width:100%;background:var(--ba-bg);padding-bottom:4px}
.ba-theme-settings__nav-list{flex-direction:row;flex-wrap:wrap;align-items:flex-start;overflow-x:visible;gap:4px;padding-bottom:2px}
.ba-theme-settings__nav-item{width:auto;flex:0 0 auto;white-space:nowrap}
.ba-theme-settings__nav-actions{flex-direction:row;flex-wrap:wrap}
.ba-theme-settings__nav-actions .ba-theme-settings__btn{width:auto}
.ba-theme-settings__content{scroll-margin-top:100px}
}
.ba-theme-settings__group{display:flex;flex-direction:column;gap:6px}
.ba-theme-settings__group-title{margin:0;font-size:12px;line-height:18px;font-weight:500}
.ba-theme-settings__group-hint{margin:0;color:var(--ba-muted);font-size:11px;line-height:16px}
.ba-theme-settings__row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 10px;padding:7px 9px;border:1px solid var(--ba-line);border-radius:8px;background:var(--ba-field)}
.ba-theme-settings__row > :first-child{flex:1 1 150px;min-width:0}
.ba-theme-settings__label{font-size:12px;line-height:17px}
.ba-theme-settings__hint{margin:1px 0 0;color:var(--ba-muted);font-size:11px;line-height:16px}
.ba-theme-settings__color-wrap{display:flex;align-items:center;gap:6px}
.ba-theme-settings__color{width:32px;height:24px;padding:0;box-sizing:border-box;appearance:none;border:1px solid var(--ba-line-strong);border-radius:6px;background:var(--ba-field);cursor:pointer}
.ba-theme-settings__color:disabled{opacity:.5;cursor:default}
.ba-theme-settings__number{width:64px;padding:4px 7px;border:1px solid var(--ba-line-strong);border-radius:6px;background:var(--ba-field);color:var(--ba-ink);font:inherit;font-size:12px}
.ba-theme-settings__preview{display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap;padding:8px 10px;border:1px solid var(--ba-line);border-radius:8px;background:var(--ba-field)}
.ba-theme-settings__preview-canvas{display:block;max-height:320px;max-width:100%;width:auto;border:1px solid var(--ba-line-strong);border-radius:4px;background:transparent}
.ba-theme-settings__preview-stage{position:relative;display:inline-block;max-width:100%}
.ba-theme-settings__static-preview{position:relative;display:inline-block;max-width:100%;overflow:hidden;border:1px solid var(--ba-line-strong);border-radius:4px;background-size:cover;background-position:center}
.ba-theme-settings__preview-image{display:block;max-width:100%;max-height:320px;width:auto;height:auto}
body[data-ds-dark-theme] .ba-theme-settings__preview-canvas,body[data-ds-dark-theme] .ba-theme-settings__static-preview{background-color:#0f1115 !important}
.ba-preview-guide{position:absolute;inset:0;z-index:1;overflow:hidden;border-radius:4px;pointer-events:none}
.ba-preview-guide__shade{position:absolute;left:0;right:0;background:rgba(0,0,0,.3)}
.ba-preview-guide__frame{position:absolute;left:0;right:0;box-sizing:border-box;border:2px solid rgba(255,255,255,.94);box-shadow:0 0 0 1px rgba(0,0,0,.55)}
.ba-preview-guide__label{position:absolute;top:4px;left:4px;padding:1px 5px;border-radius:4px;background:rgba(0,0,0,.58);color:#fff;font-size:10px;line-height:14px;white-space:nowrap}
.ba-preview-guide__card{box-sizing:border-box;flex:0 1 auto;min-height:0;padding:calc(8px * var(--ba-card-pad-scale,1)) 12px;border-radius:10px;border:1px solid rgba(255,255,255,.55);background:rgba(255,255,255,var(--ba-card-opacity,.82));color:var(--ba-card-ink,#0F1115);box-shadow:0 1px 4px rgba(15,23,42,.08);overflow:hidden}
body[data-ds-dark-theme] .ba-preview-guide__card{background:rgba(8,10,14,var(--ba-card-opacity,.82));color:var(--ba-card-ink,#0F1115);border-color:rgba(255,255,255,.12);box-shadow:0 1px 4px rgba(0,0,0,.3)}
.ba-preview-guide__card--reasoning{padding:calc(2px * var(--ba-card-pad-scale,1)) 10px;border-radius:8px;border-color:rgba(255,255,255,.4);background:rgba(255,255,255,var(--ba-card-opacity,.55));color:var(--ba-card-ink,#61666B);box-shadow:0 1px 3px rgba(15,23,42,.06)}
body[data-ds-dark-theme] .ba-preview-guide__card--reasoning{border-color:rgba(255,255,255,.1);background:rgba(8,10,14,var(--ba-card-opacity,.55));color:var(--ba-card-ink,#61666B);box-shadow:0 1px 3px rgba(0,0,0,.25)}
.ba-preview-guide__card--user{align-self:flex-end;max-width:72%;border-radius:14px;padding:calc(10px * var(--ba-card-pad-scale,1)) 12px}
.ba-preview-guide__card-title{font-size:11px;font-weight:600;line-height:16px}
.ba-preview-guide__card-text{font-size:10px;line-height:15px;opacity:.86}
.ba-card-preview{display:flex;flex-direction:column;gap:3px;padding:6px 8px;border:1px solid var(--ba-line);border-radius:8px;background:var(--ba-field)}
.ba-card-preview__stage{display:flex;align-items:flex-start;justify-content:center;box-sizing:border-box;height:190px;padding:8px;border-radius:8px;overflow:hidden;background-color:#8fa2b6;background-size:cover;background-position:center}
.ba-card-primary{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px}
.ba-card-primary__item{display:flex;flex-direction:column;gap:3px;min-width:0;box-sizing:border-box;padding:6px 8px;border:1px solid var(--ba-line);border-radius:8px;background:var(--ba-field)}
.ba-card-primary__item .ba-theme-settings__row-actions{width:100%;justify-content:flex-start}
.ba-card-primary__item .ba-theme-settings__range{flex:1;min-width:0;max-width:none;width:auto}
.ba-card-preview__stack{width:100%;display:flex;flex-direction:column;gap:6px}
.ba-theme-settings__preview-controls{display:flex;flex-direction:column;gap:6px;min-width:150px;flex:1}
.ba-theme-settings__range{width:100%;max-width:180px;accent-color:var(--ba-accent)}
.ba-theme-settings__preview-actions{display:flex;gap:6px;flex-wrap:wrap}
.ba-theme-settings__switch{position:relative;flex:none;width:32px;height:20px;padding:0;border:1px solid var(--ba-line-strong);border-radius:999px;background:var(--ba-surface);cursor:pointer;transition:background .15s,border-color .15s}
.ba-theme-settings__switch:disabled{opacity:.5;cursor:default}
.ba-theme-settings__switch[aria-checked="true"]{background:var(--ba-accent);border-color:var(--ba-accent)}
.ba-theme-settings__knob{position:absolute;top:1px;left:1px;width:14px;height:14px;border-radius:50%;background:var(--ba-ink);box-shadow:0 1px 2px rgba(0,0,0,.2);transition:transform .15s,background .15s}
.ba-theme-settings__switch[aria-checked="true"] .ba-theme-settings__knob{transform:translateX(12px);background:var(--ba-accent-ink)}
.ba-theme-settings__actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ba-theme-settings__row-actions{flex:0 0 auto;display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap;max-width:100%}
.ba-theme-settings__palette-subtitle{margin:2px 0 0;font-size:11px;line-height:16px;color:var(--ba-muted)}
.ba-theme-settings__palette-subtitle-hint{display:block;color:var(--ba-muted);font-size:11px;line-height:16px}
.ba-theme-settings__pair{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:6px 10px;max-width:100%}
.ba-theme-settings__mode-field{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.ba-theme-settings__pair-mode{color:var(--ba-muted);font-size:10px;line-height:14px;white-space:nowrap}
.ba-theme-settings__item-reset{flex:none;padding:2px 6px;border:1px solid var(--ba-line-strong);border-radius:5px;background:transparent;color:var(--ba-ink);font:inherit;font-size:11px;line-height:16px;cursor:pointer;white-space:nowrap}
.ba-theme-settings__item-reset:disabled{opacity:.4;cursor:default}
.ba-theme-settings__btn{padding:4px 10px;border-radius:6px;font:inherit;font-size:12px;line-height:17px;cursor:pointer}
.ba-theme-settings__btn:disabled{opacity:.5;cursor:default}
.ba-theme-settings__btn--primary{border:1px solid transparent;background:var(--ba-accent);color:var(--ba-accent-ink)}
.ba-theme-settings__btn--primary:disabled{opacity:1;border-color:var(--ba-line);background:var(--ba-surface);color:var(--ba-muted)}
.ba-theme-settings__btn--secondary{border:1px solid var(--ba-line-strong);background:transparent;color:var(--ba-ink)}
.ba-color-picker{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;background:rgba(0,0,0,.45)}
.ba-color-picker__panel{width:min(280px,100%);max-height:90vh;overflow:auto;box-sizing:border-box;padding:12px;border:1px solid var(--ba-line-strong);border-radius:12px;background:var(--ba-bg);color:var(--ba-ink);box-shadow:0 16px 48px rgba(0,0,0,.35)}
.ba-color-picker__head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.ba-color-picker__title{font-weight:500}
.ba-color-picker__sv{position:relative;width:100%;height:120px;box-sizing:border-box;border:1px solid var(--ba-line);border-radius:8px;overflow:hidden;cursor:crosshair;background-image:linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,transparent)}
.ba-color-picker__sv-knob{position:absolute;width:16px;height:16px;margin:-8px 0 0 -8px;box-sizing:border-box;border:2px solid #fff;border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.6);pointer-events:none}
.ba-color-picker__hue{position:relative;height:14px;margin-top:10px;border:1px solid var(--ba-line);border-radius:999px;cursor:pointer}
.ba-color-picker__hue-knob{position:absolute;top:-3px;width:14px;height:20px;margin-left:-7px;box-sizing:border-box;border:2px solid #fff;border-radius:5px;box-shadow:0 0 0 1px rgba(0,0,0,.6);pointer-events:none}
.ba-color-picker__value{display:flex;align-items:center;gap:6px;margin-top:10px}
.ba-color-picker__preview{width:26px;height:26px;flex:none;box-sizing:border-box;border:1px solid var(--ba-line-strong);border-radius:6px}
.ba-color-picker__presets{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.ba-color-picker__preset{width:22px;height:22px;padding:0;box-sizing:border-box;border:1px solid var(--ba-line-strong);border-radius:50%;cursor:pointer}
.ba-color-picker__defaults{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.ba-color-picker__default{flex:1 1 130px;display:flex;align-items:center;gap:6px;min-width:0;padding:5px 7px;box-sizing:border-box;border:1px solid var(--ba-line-strong);border-radius:8px;background:var(--ba-field);color:var(--ba-ink);font:inherit;font-size:11px;line-height:15px;text-align:left;cursor:pointer}
.ba-color-picker__default-chip{flex:none;width:18px;height:18px;box-sizing:border-box;border:1px solid var(--ba-line-strong);border-radius:5px}
.ba-color-picker__default-meta{display:flex;flex-direction:column;min-width:0}
.ba-color-picker__default-hex{color:var(--ba-muted);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;line-height:13px}
.ba-theme-settings__notice{margin:0;font-size:11px;line-height:16px;color:var(--ba-muted)}
.ba-theme-settings__notice--ok{color:var(--ba-ink)}
.ba-theme-settings__notice--error{color:var(--ba-danger)}
.ba-theme-settings__link{padding:0;border:0;background:none;color:var(--ba-ink);font:inherit;font-size:11px;line-height:16px;cursor:pointer;text-decoration:underline}
.ba-theme-settings__tiers-details{margin-top:8px;border:1px solid var(--ba-line);border-radius:8px;background:var(--ba-surface)}
.ba-theme-settings__tiers-summary{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:5px 7px;color:var(--ba-muted);font-size:11px;line-height:16px;cursor:pointer;list-style:none}
.ba-theme-settings__tiers-summary::-webkit-details-marker{display:none}
.ba-theme-settings__tiers-summary::after{content:'▾';font-size:11px;line-height:11px;color:var(--ba-muted)}
.ba-theme-settings__tiers-details[open] .ba-theme-settings__tiers-summary::after{transform:rotate(180deg)}
.ba-theme-settings__tiers{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:6px;padding:0 6px 6px}
.ba-theme-settings__tier-rows{display:flex;flex-direction:column;gap:6px;padding:0 6px 6px}
.ba-theme-settings__tier{display:flex;align-items:flex-start;gap:6px;min-width:0;box-sizing:border-box;padding:6px;border:1px solid var(--ba-line);border-radius:8px;background:var(--ba-field)}
.ba-theme-settings__tier-chip{flex:none;width:22px;height:22px;box-sizing:border-box;border:1px solid var(--ba-line-strong);border-radius:6px}
.ba-theme-settings__tier-meta{display:flex;flex-direction:column;min-width:0}
.ba-theme-settings__tier-name{color:var(--ba-ink);font-size:11px;line-height:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ba-theme-settings__tier-hint{color:var(--ba-muted);font-size:10px;line-height:14px;overflow:hidden;text-overflow:ellipsis}
.ba-theme-settings__tier-value{color:var(--ba-muted);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;line-height:14px}
.ba-theme-settings__nav-subitem{display:block;width:auto;box-sizing:border-box;padding:5px 7px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--ba-muted);font:inherit;font-size:12px;line-height:18px;text-align:left;cursor:pointer;white-space:nowrap}
.ba-theme-settings__nav-subitem:hover{background:var(--ba-surface);color:var(--ba-ink)}
.ba-theme-settings__nav-subitem--active{background:var(--ba-surface);color:var(--ba-ink);font-weight:500}
.ba-color-preview-block{display:flex;flex-direction:column;gap:3px;padding:6px 8px;border:1px solid var(--ba-line);border-radius:8px;background:var(--ba-field)}
.ba-color-preview__linkrow{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.ba-card-preview__stage.ba-color-preview-stage--chat{height:230px}
.ba-color-preview__send{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;border-radius:999px;font-size:10px;line-height:15px}
.ba-font-preview__link{text-decoration:underline}
.ba-font-preview__composer{display:flex;align-items:center;justify-content:space-between;gap:6px;box-sizing:border-box;padding:4px 6px;border:1px solid rgba(255,255,255,.45);border-radius:9px}
.ba-page-preview{width:min(100%,300px);box-sizing:border-box;border:1px solid;border-radius:10px;overflow:hidden;font-size:10px;line-height:14px;box-shadow:0 2px 8px rgba(0,0,0,.12)}
.ba-page-preview__head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 8px;border-bottom:1px solid}
.ba-page-preview__title{font-size:11px;font-weight:600;line-height:15px}
.ba-page-preview__tabs{display:flex;gap:4px;padding:4px 6px;border-bottom:1px solid;overflow:hidden}
.ba-page-preview__tab{padding:2px 6px;border-radius:5px;white-space:nowrap;font-size:10px;line-height:14px}
.ba-page-preview__body{display:flex;flex-direction:column;gap:3px;padding:6px 8px}
.ba-page-preview__card{display:flex;flex-direction:column;gap:3px;padding:5px;border:1px solid;border-radius:6px}
.ba-page-preview__row{padding:3px 5px;border-radius:4px}
.ba-page-preview__btn{align-self:flex-start;padding:2px 8px;border-radius:5px;font-size:10px;line-height:15px}
.ba-info-dialog{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;background:rgba(0,0,0,.45)}
.ba-info-dialog__panel{width:min(520px,100%);max-height:min(80vh,720px);overflow:auto;box-sizing:border-box;padding:14px 16px;border:1px solid var(--ba-line-strong);border-radius:12px;background:var(--ba-bg);color:var(--ba-ink);box-shadow:0 16px 48px rgba(0,0,0,.35)}
.ba-info-dialog__head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px}
.ba-info-dialog__title{margin:0;font-size:14px;line-height:20px;font-weight:500}
.ba-info-dialog__body{font-size:12px;line-height:18px}
.ba-info-dialog__body p{margin:0 0 8px}
.ba-info-dialog__body p:last-child{margin-bottom:0}
.ba-info-dialog__body ul{margin:0 0 8px;padding-left:18px}
.ba-info-dialog__body li{margin:0 0 4px}
`

    const viewportAspect = () => {
      const width = (typeof window !== 'undefined' && window.innerWidth) || 1080
      const height = (typeof window !== 'undefined' && window.innerHeight) || 1920
      return width / Math.max(1, height)
    }

    const isDesktopViewport = () => {
      if (typeof window === 'undefined') return false
      const root = typeof document !== 'undefined' ? document.documentElement : null
      if (root && (root.hasAttribute('data-windows-titlebar') || root.hasAttribute('data-platform'))) return true
      if (typeof window.matchMedia === 'function') {
        try {
          return window.matchMedia('(hover: hover) and (pointer: fine)').matches
        } catch {}
      }
      return (window.innerWidth || 0) >= 900
    }

    const captureVideoFrame = (video) => {
      try {
        if (!video || !video.videoWidth || !video.videoHeight || typeof document === 'undefined') return ''
        const maxSide = 480
        const ratio = Math.min(1, maxSide / Math.max(video.videoWidth, video.videoHeight))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(video.videoWidth * ratio))
        canvas.height = Math.max(1, Math.round(video.videoHeight * ratio))
        const ctx = canvas.getContext('2d')
        if (!ctx) return ''
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        return canvas.toDataURL('image/jpeg', 0.82)
      } catch {
        return ''
      }
    }

    const clamp = (value, min, max) => Math.max(min, Math.min(max, value))
    const wrapDeg = (value) => ((value % 360) + 360) % 360
    const fileBaseName = (value) => {
      const text = String(value || '')
      const index = Math.max(text.lastIndexOf('/'), text.lastIndexOf('\\'))
      return index >= 0 ? text.slice(index + 1) : text
    }

    async function uploadWallpaperBlob(name, blob, type) {
      const response = await fetch('/chat-canvas/wallpaper?name=' + encodeURIComponent(name), {
        method: 'POST',
        headers: { 'content-type': type || 'application/octet-stream' },
        body: blob,
      })
      const data = await response.json().catch(() => null)
      if (!response.ok || !data || !data.ok) {
        throw new Error((data && data.error) || ('HTTP ' + response.status))
      }
      return data
    }

    const MEDIA_FILE_FIELDS = [
      'wallpaperImage', 'wallpaperSource', 'wallpaperVideo', 'wallpaperBlurImage',
      'splashImage', 'splashSource', 'splashBlurImage',
    ]
    const mediaFileNames = (state) => {
      const names = new Set()
      for (const key of MEDIA_FILE_FIELDS) {
        const name = fileBaseName(state && state[key])
        if (name) names.add(name)
      }
      return names
    }
    // 设置保存成功后，删除不再被任何配置字段引用的旧媒体文件；仍在使用中的文件由 Host 拒绝删除。
    async function deleteReplacedMedia(before, after) {
      const keep = mediaFileNames(after)
      for (const name of mediaFileNames(before)) {
        if (keep.has(name)) continue
        try {
          await fetch('/chat-canvas/wallpaper?name=' + encodeURIComponent(name), { method: 'DELETE' })
        } catch {}
      }
    }

    async function refreshThemeCss() {
      const response = await fetch('/chat-canvas/theme.css', { cache: 'no-store' })
      if (!response.ok) throw new Error('HTTP ' + response.status)
      const css = await response.text()
      if (!css.includes('dsh-chat-canvas')) throw new Error('theme css missing marker')
      const styles = Array.from(document.querySelectorAll('style'))
        .filter((el) => (el.textContent || '').includes('dsh-chat-canvas'))
      if (styles.length === 0) {
        const style = document.createElement('style')
        style.setAttribute('data-chat-canvas-style', '')
        style.textContent = css
        const parent = (document.head || document.body || document.documentElement)
        if (!parent || typeof parent.appendChild !== 'function') throw new Error('theme style parent not found')
        parent.appendChild(style)
        return
      }
      for (const style of styles) style.textContent = css
    }

    function drawTransformed(ctx, img, centerX, centerY, coverWidth, coverHeight, zoom, rotation) {
      const rad = (rotation * Math.PI) / 180
      const cos = Math.abs(Math.cos(rad))
      const sin = Math.abs(Math.sin(rad))
      const rotatedWidth = Math.max(1, img.width * cos + img.height * sin)
      const rotatedHeight = Math.max(1, img.width * sin + img.height * cos)
      const scale = Math.max(coverWidth / rotatedWidth, coverHeight / rotatedHeight) * zoom
      ctx.save()
      ctx.translate(centerX, centerY)
      ctx.rotate(rad)
      ctx.scale(scale, scale)
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, -img.width / 2, -img.height / 2)
      ctx.restore()
    }

    function paintCover(ctx, img, width, height, zoom, rotation, offsetX, offsetY) {
      ctx.clearRect(0, 0, width, height)
      drawTransformed(ctx, img, width / 2 + offsetX * width, height / 2 + offsetY * height, width, height, zoom, rotation)
    }

    const FEATHER_RATIO = 0.08

    function createFeatheredImage(img) {
      const maxSide = 2400
      const downscale = Math.min(1, maxSide / Math.max(1, img.width, img.height))
      const width = Math.max(1, Math.round(img.width * downscale))
      const height = Math.max(1, Math.round(img.height * downscale))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) return img
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, 0, 0, width, height)
      const feather = Math.max(1, Math.round(Math.min(width, height) * FEATHER_RATIO))
      const verticalFade = Math.min(0.45, feather / Math.max(1, height))
      const horizontalFade = Math.min(0.45, feather / Math.max(1, width))
      ctx.globalCompositeOperation = 'destination-in'
      const vertical = ctx.createLinearGradient(0, 0, 0, height)
      vertical.addColorStop(0, 'rgba(0,0,0,0)')
      vertical.addColorStop(verticalFade, 'rgba(0,0,0,1)')
      vertical.addColorStop(1 - verticalFade, 'rgba(0,0,0,1)')
      vertical.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = vertical
      ctx.fillRect(0, 0, width, height)
      const horizontal = ctx.createLinearGradient(0, 0, width, 0)
      horizontal.addColorStop(0, 'rgba(0,0,0,0)')
      horizontal.addColorStop(horizontalFade, 'rgba(0,0,0,1)')
      horizontal.addColorStop(1 - horizontalFade, 'rgba(0,0,0,1)')
      horizontal.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = horizontal
      ctx.fillRect(0, 0, width, height)
      ctx.globalCompositeOperation = 'source-over'
      return canvas
    }

    async function createBlurBase(img, aspect, rotation, zoom, offsetX, offsetY) {
      const width = 540
      const height = Math.max(2, Math.round(width / Math.max(0.1, aspect)))
      const rotationDeg = Number(rotation) || 0
      const zoomValue = Math.max(0.1, Number(zoom) || 1)
      const offsetXValue = Number(offsetX) || 0
      const offsetYValue = Number(offsetY) || 0
      const blur = Math.max(4, Math.round(width * 0.03))
      const margin = Math.max(24, Math.ceil(blur * 2.5))
      const tempWidth = width + margin * 2
      const tempHeight = height + margin * 2
      const temp = document.createElement('canvas')
      temp.width = tempWidth
      temp.height = tempHeight
      const tempCtx = temp.getContext('2d')
      tempCtx.imageSmoothingQuality = 'high'
      drawTransformed(tempCtx, img, tempWidth / 2, tempHeight / 2, tempWidth, tempHeight, 1.12, rotationDeg)
      drawTransformed(
        tempCtx,
        img,
        margin + width / 2 + offsetXValue * width,
        margin + height / 2 + offsetYValue * height,
        width,
        height,
        zoomValue,
        rotationDeg,
      )
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      const drawWithBlur = () => {
        ctx.drawImage(temp, -margin, -margin)
      }
      if ('filter' in ctx) {
        try {
          ctx.save()
          ctx.filter = 'blur(' + blur + 'px)'
          drawWithBlur()
          ctx.restore()
        } catch {
          ctx.save()
          ctx.filter = 'none'
          drawWithBlur()
          ctx.restore()
        }
      } else {
        const smallWidth = 32
        const smallHeight = Math.max(2, Math.round(smallWidth / Math.max(0.1, aspect)))
        const small = document.createElement('canvas')
        small.width = smallWidth
        small.height = smallHeight
        const smallCtx = small.getContext('2d')
        smallCtx.imageSmoothingQuality = 'high'
        smallCtx.drawImage(temp, margin, margin, width, height, 0, 0, smallWidth, smallHeight)
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(small, 0, 0, width, height)
      }
      return await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
    }

    function normalizeHex(input) {
      let value = String(input || '').trim()
      if (!value) return null
      if (!value.startsWith('#')) value = '#' + value
      if (/^#[0-9a-fA-F]{3}$/.test(value)) {
        value = '#' + value[1] + value[1] + value[2] + value[2] + value[3] + value[3]
      }
      return /^#[0-9a-fA-F]{6}$/.test(value) ? value.toUpperCase() : null
    }

    function rgbaFromHex(input, alpha) {
      const value = normalizeHex(input) || '#000000'
      const number = parseInt(value.slice(1), 16)
      const red = (number >> 16) & 255
      const green = (number >> 8) & 255
      const blue = number & 255
      const opacity = Math.round(clamp(Number(alpha) || 0, 0, 1) * 1000) / 1000
      return `rgba(${red},${green},${blue},${opacity})`
    }

    function loadImage(src) {
      return new Promise((resolve, reject) => {
        const img = new Image()
        img.onload = () => resolve(img)
        img.onerror = () => reject(new Error('image load failed'))
        img.src = src
      })
    }

    function hexToRgbParts(hex) {
      const value = normalizeHex(hex)
      if (!value) return null
      const n = parseInt(value.slice(1), 16)
      return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 }
    }

    function mixHex(from, to, weightTo) {
      const a = normalizeHex(from) || '#000000'
      const b = normalizeHex(to) || '#FFFFFF'
      const ai = parseInt(a.slice(1), 16)
      const bi = parseInt(b.slice(1), 16)
      const t = clamp(Number(weightTo) || 0, 0, 1)
      const channel = (shift) => {
        const x = (ai >> shift) & 255
        const y = (bi >> shift) & 255
        return Math.round(x + (y - x) * t)
      }
      const hex = (value) => value.toString(16).padStart(2, '0')
      return '#' + hex(channel(16)) + hex(channel(8)) + hex(channel(0))
    }

    const PAGE_COLOR_DEFAULTS = { bg: '#FFFFFF', card: '#F5F5F6', border: '#DDDEDE', hover: '#F1F1F1', selected: '#E7E7E8' }

    // 与 Host 的 buildUiPalette 保持同一套规则：5 项直接颜色，强调/蓝色界面跟链接色。
    function uiPalette(overrides = {}, linkColor) {
      const bg = normalizeHex(overrides.bg) || PAGE_COLOR_DEFAULTS.bg
      const card = normalizeHex(overrides.card) || PAGE_COLOR_DEFAULTS.card
      const border = normalizeHex(overrides.border) || PAGE_COLOR_DEFAULTS.border
      const hover = normalizeHex(overrides.hover) || PAGE_COLOR_DEFAULTS.hover
      const selected = normalizeHex(overrides.selected) || PAGE_COLOR_DEFAULTS.selected
      return {
        bg,
        card,
        border,
        hover,
        selected,
        line: border,
        lineStrong: border,
        field: card,
        surface: selected,
        accent: normalizeHex(linkColor) || DEFAULTS.linkColor,
      }
    }

    function rgbToHsv(r, g, b) {
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      const d = max - min
      let h = 0
      if (d !== 0) {
        if (max === r) h = 60 * (((g - b) / d) % 6)
        else if (max === g) h = 60 * ((b - r) / d + 2)
        else h = 60 * ((r - g) / d + 4)
      }
      if (h < 0) h += 360
      return { h, s: max === 0 ? 0 : d / max, v: max }
    }

    function hexToHsv(hex) {
      const rgb = hexToRgbParts(hex)
      if (!rgb) return { h: 0, s: 0, v: 0 }
      return rgbToHsv(rgb.r, rgb.g, rgb.b)
    }

    function hsvToHex(h, s, v) {
      const hue = ((h % 360) + 360) % 360
      const sat = clamp(s, 0, 1)
      const val = clamp(v, 0, 1)
      const c = val * sat
      const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
      let r = 0
      let g = 0
      let b = 0
      if (hue < 60) { r = c; g = x }
      else if (hue < 120) { r = x; g = c }
      else if (hue < 180) { g = c; b = x }
      else if (hue < 240) { g = x; b = c }
      else if (hue < 300) { r = x; b = c }
      else { r = c; b = x }
      const m = val - c
      const toHex = (n) => Math.round(clamp(n + m, 0, 1) * 255).toString(16).padStart(2, '0')
      return ('#' + toHex(r) + toHex(g) + toHex(b)).toUpperCase()
    }

    const COLOR_PRESETS = [
      '#FFFFFF', '#F5F5F5', '#D9D9D9', '#9A9A9A', '#4A4A4A', '#000000',
      '#E53935', '#FB8C00', '#FDD835', '#43A047', '#00ACC1', '#1E88E5',
      '#3949AB', '#8E24AA', '#D81B60', '#6D4C41',
      '#FFCDD2', '#FFE0B2', '#FFF9C4', '#C8E6C9', '#B2EBF2', '#BBDEFB',
      '#C5CAE9', '#E1BEE7', '#F8BBD0',
    ]

    function ColorPicker({ value, label, onChange, onClose, t, defaultOptions }) {
      const [hsv, setHsv] = useState(() => hexToHsv(value))
      const svRef = useRef(null)
      const hueRef = useRef(null)
      const svDragRef = useRef(false)
      const hueDragRef = useRef(false)
      useEffect(() => {
        if (hsvToHex(hsv.h, hsv.s, hsv.v) !== normalizeHex(value)) setHsv(hexToHsv(value))
      }, [value])
      const current = hsvToHex(hsv.h, hsv.s, hsv.v)
      const apply = (next) => {
        setHsv(next)
        onChange(hsvToHex(next.h, next.s, next.v))
      }
      const updateSv = (clientX, clientY) => {
        const el = svRef.current
        if (!el) return
        const rect = el.getBoundingClientRect()
        const s = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1)
        const v = 1 - clamp((clientY - rect.top) / Math.max(1, rect.height), 0, 1)
        apply({ h: hsv.h, s, v })
      }
      const updateHue = (clientX) => {
        const el = hueRef.current
        if (!el) return
        const rect = el.getBoundingClientRect()
        const h = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1) * 360
        apply({ h, s: hsv.s, v: hsv.v })
      }
      const svDown = (event) => {
        try { event.currentTarget.setPointerCapture(event.pointerId) } catch {}
        svDragRef.current = true
        updateSv(event.clientX, event.clientY)
      }
      const svMove = (event) => {
        if (svDragRef.current) updateSv(event.clientX, event.clientY)
      }
      const svUp = (event) => {
        svDragRef.current = false
        try { event.currentTarget.releasePointerCapture(event.pointerId) } catch {}
      }
      const hueDown = (event) => {
        try { event.currentTarget.setPointerCapture(event.pointerId) } catch {}
        hueDragRef.current = true
        updateHue(event.clientX)
      }
      const hueMove = (event) => {
        if (hueDragRef.current) updateHue(event.clientX)
      }
      const hueUp = (event) => {
        hueDragRef.current = false
        try { event.currentTarget.releasePointerCapture(event.pointerId) } catch {}
      }
      return h('div', { className: 'ba-color-picker', onClick: onClose },
        h('div', { className: 'ba-color-picker__panel', onClick: (event) => event.stopPropagation() },
          h('div', { className: 'ba-color-picker__head' },
            h('div', { className: 'ba-color-picker__title' }, label),
            h('button', {
              type: 'button',
              className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
              onClick: onClose,
            }, t('pickerDone')),
          ),
          h('div', {
            className: 'ba-color-picker__sv',
            ref: svRef,
            style: { backgroundColor: 'hsl(' + hsv.h + ', 100%, 50%)', touchAction: 'none' },
            onPointerDown: svDown,
            onPointerMove: svMove,
            onPointerUp: svUp,
            onPointerCancel: svUp,
          }, h('div', {
            className: 'ba-color-picker__sv-knob',
            style: { left: (hsv.s * 100) + '%', top: ((1 - hsv.v) * 100) + '%' },
          })),
          h('div', {
            className: 'ba-color-picker__hue',
            ref: hueRef,
            style: {
              background: 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)',
              touchAction: 'none',
            },
            onPointerDown: hueDown,
            onPointerMove: hueMove,
            onPointerUp: hueUp,
            onPointerCancel: hueUp,
          }, h('div', {
            className: 'ba-color-picker__hue-knob',
            style: { left: ((hsv.h / 360) * 100) + '%' },
          })),
          h('div', { className: 'ba-color-picker__value' },
            h('span', { className: 'ba-color-picker__preview', style: { background: current } }),
          ),
          defaultOptions && defaultOptions.length > 0 && h('div', { className: 'ba-color-picker__defaults' },
            ...defaultOptions.map((option) => h('button', {
              key: option.color,
              type: 'button',
              className: 'ba-color-picker__default',
              onClick: () => {
                setHsv(hexToHsv(option.color))
                onChange(option.color)
              },
            },
            h('span', { className: 'ba-color-picker__default-chip', style: { background: option.color } }),
            h('span', { className: 'ba-color-picker__default-meta' },
              h('span', null, option.label),
              h('span', { className: 'ba-color-picker__default-hex' }, option.color),
            ),
            )),
          ),
          h('div', { className: 'ba-color-picker__presets' },
            ...COLOR_PRESETS.map((color) => h('button', {
              key: color,
              type: 'button',
              className: 'ba-color-picker__preset',
              title: color,
              'aria-label': color,
              style: { background: color },
              onClick: () => {
                setHsv(hexToHsv(color))
                onChange(color)
              },
            })),
          ),
        ),
      )
    }

    function renderPreviewCards(cards) {
      return (cards || []).map((card) => h('div', {
        key: card.key,
        className: card.className,
        style: card.style,
      },
      h('div', { className: 'ba-preview-guide__card-title' }, card.title),
      h('div', { className: 'ba-preview-guide__card-text' }, card.text),
      ))
    }

    function PreviewGuide({ guide, label, showBottom = true, showFrame = true }) {
      const top = clamp(guide.top, 0, 0.7)
      const bottom = clamp(guide.bottom, top + 0.15, 1)
      return h('div', { className: 'ba-preview-guide', 'aria-hidden': true },
        h('div', { className: 'ba-preview-guide__shade', style: { top: 0, height: (top * 100) + '%' } }),
        showBottom && h('div', { className: 'ba-preview-guide__shade', style: { top: (bottom * 100) + '%', bottom: 0 } }),
        showFrame && h('div', {
          className: 'ba-preview-guide__frame',
          style: { top: (top * 100) + '%', height: ((bottom - top) * 100) + '%' },
        }, h('span', { className: 'ba-preview-guide__label' }, label)),
      )
    }

    function ColorField({ value, label, disabled, onChange, t, defaultOptions }) {
      const [open, setOpen] = useState(false)
      const colorValue = normalizeHex(value) || '#000000'
      const overlay = open
        ? h(ColorPicker, {
          value: colorValue,
          label,
          onChange,
          onClose: () => setOpen(false),
          t,
          defaultOptions,
        })
        : null
      const portal = overlay && createPortal && typeof document !== 'undefined'
        ? createPortal(overlay, document.body)
        : overlay
      return h(React.Fragment, null,
        h('div', { className: 'ba-theme-settings__color-wrap' },
          h('button', {
            type: 'button',
            className: 'ba-theme-settings__color',
            style: { background: colorValue },
            disabled,
            'aria-label': label,
            title: label,
            onClick: () => setOpen(true),
          }),
        ),
        portal,
      )
    }

    function ChatCanvasSettingsIcon({ size = 16 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': 'true',
        focusable: 'false',
      },
      h('rect', {
        x: 3,
        y: 5,
        width: 18,
        height: 14,
        rx: 3,
        stroke: 'currentColor',
        strokeWidth: 1.6,
      }),
      h('circle', { cx: 17, cy: 9, r: 1.5, fill: 'currentColor' }),
      h('path', {
        d: 'M3.5 16.5 9 11l3.6 3.6L15.5 12l5 5.2',
        stroke: 'currentColor',
        strokeWidth: 1.6,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }))
    }

    return {
      inject: ['slots', 'locale', 'configForms'],
      apply(ctx) {
        // 页面启动时同步一次 Host 里的实时 CSS，避免已打开的页面停留在旧注入内容。
        void refreshThemeCss().catch(() => false)
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'chat-canvas: dictionaries')
        const t = ctx.locale.bind(NS)
        const form = ctx.configForms.get(ENTRY_ID)

        function BaThemeSettings() {
          const [snap, setSnap] = useState(() => form.getSnapshot())
          const [draft, setDraft] = useState(null)
          const [busy, setBusy] = useState(false)
          const [uploading, setUploading] = useState(false)
          const [videoUploading, setVideoUploading] = useState(false)
          const [videoAspect, setVideoAspect] = useState(null)
          const [videoFrame, setVideoFrame] = useState('')
          const [blurring, setBlurring] = useState(false)
          const [splashUploading, setSplashUploading] = useState(false)
          const [splashBlurring, setSplashBlurring] = useState(false)
          const [pendingImage, setPendingImage] = useState(null)
          const [splashPendingImage, setSplashPendingImage] = useState(null)
          const [zoom, setZoom] = useState(1)
          const [rotation, setRotation] = useState(0)
          const [offsetX, setOffsetX] = useState(0)
          const [offsetY, setOffsetY] = useState(0)
          const [splashZoom, setSplashZoom] = useState(1)
          const [splashRotation, setSplashRotation] = useState(0)
          const [splashOffsetX, setSplashOffsetX] = useState(0)
          const [splashOffsetY, setSplashOffsetY] = useState(0)
          const [splashBlurBasePending, setSplashBlurBasePending] = useState(false)
          const [guide, setGuide] = useState({ top: 0.1, bottom: 0.8 })
          const [notice, setNotice] = useState(null)
          const [section, setSection] = useState('image')
          const [imageTab, setImageTab] = useState('main')
          const [colorTab, setColorTab] = useState('text')
          const [helpOpen, setHelpOpen] = useState(false)
          const [resetConfirm, setResetConfirm] = useState(null)
          const activeSection = section === 'splash'
            ? 'image'
            : section === 'layers'
              ? 'mask'
              : SECTIONS.some(([id]) => id === section) ? section : 'image'
          const mediaFileRef = useRef(null)
          const splashFileRef = useRef(null)
          const previewRef = useRef(null)
          const splashPreviewRef = useRef(null)
          const pointersRef = useRef(new Map())
          const gestureRef = useRef(null)
          const splashPointersRef = useRef(new Map())
          const splashGestureRef = useRef(null)
          const videoPointersRef = useRef(new Map())
          const videoGestureRef = useRef(null)
          const rootRef = useRef(null)

          useEffect(() => form.subscribe(() => setSnap(form.getSnapshot())), [])
          useEffect(() => {
            if (!helpOpen || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return
            const onKeyDown = (event) => {
              if (event.key === 'Escape') setHelpOpen(false)
            }
            window.addEventListener('keydown', onKeyDown)
            return () => window.removeEventListener('keydown', onKeyDown)
          }, [helpOpen])
          useEffect(() => {
            if (typeof document === 'undefined' || typeof window === 'undefined') return
            const measure = () => {
              const height = window.innerHeight || 1
              let top = 76 / height
              let bottom = 1 - 170 / height
              const header = document.querySelector('[class*="centerCol"] header')
              const composer = document.querySelector('[data-composer-seat]')
              if (header) {
                const rect = header.getBoundingClientRect()
                if (rect.height > 0) top = rect.bottom / height
              }
              if (composer) {
                const rect = composer.getBoundingClientRect()
                if (rect.height > 0) bottom = rect.top / height
              }
              top = clamp(top, 0, 0.6)
              bottom = clamp(bottom, top + 0.15, 1)
              setGuide((prev) => (Math.abs(prev.top - top) < 0.001 && Math.abs(prev.bottom - bottom) < 0.001
                ? prev
                : { top, bottom }))
            }
            measure()
            let raf = 0
            if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(measure)
            if (typeof window.addEventListener === 'function') window.addEventListener('resize', measure)
            return () => {
              if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf)
              if (typeof window.removeEventListener === 'function') window.removeEventListener('resize', measure)
            }
          }, [])
          useEffect(() => {
            if (!pendingImage || !previewRef.current) return
            const aspect = viewportAspect()
            const width = 720
            const height = Math.max(1, Math.round(width / aspect))
            const canvas = previewRef.current
            canvas.width = width
            canvas.height = height
            paintCover(canvas.getContext('2d'), pendingImage.sharpImg || pendingImage.img, width, height, zoom, rotation, offsetX, offsetY)
          }, [pendingImage, zoom, rotation, offsetX, offsetY])
          useEffect(() => {
            if (!splashPendingImage || !splashPreviewRef.current) return
            const aspect = viewportAspect()
            const width = 720
            const height = Math.max(1, Math.round(width / aspect))
            const canvas = splashPreviewRef.current
            canvas.width = width
            canvas.height = height
            paintCover(
              canvas.getContext('2d'),
              splashPendingImage.sharpImg || splashPendingImage.img,
              width,
              height,
              splashZoom,
              splashRotation,
              splashOffsetX,
              splashOffsetY,
            )
          }, [splashPendingImage, splashZoom, splashRotation, splashOffsetX, splashOffsetY])

          const actual = { ...DEFAULTS, ...(snap.value || {}) }
          const shown = draft || actual
          const ready = snap.status === 'ready'
          const mainWallpaperMedia = pendingImage
            ? 'image'
            : shown.wallpaperVideo && shown.wallpaperMedia !== 'image'
              ? 'video'
              : shown.wallpaperImage
                ? 'image'
                : shown.wallpaperVideo ? 'video' : ''
          const desktopViewport = isDesktopViewport()
          const locked = !ready || !snap.writable || busy
          const dirty = ALL_FIELDS.some((key) => shown[key] !== actual[key])
          const overridden = ALL_FIELDS.some((key) => actual[key] !== DEFAULTS[key])
          // 预览中已选图/改了缩放旋转位置/打开了模糊底但未生成时，底部“保存”也要提交壁纸。
          const pendingWallpaper = Boolean(pendingImage) && (
            Boolean(pendingImage.file)
            || Math.round(zoom * 1000) !== Math.round((Number(actual.wallpaperScale) || 1) * 1000)
            || Math.round(rotation * 1000) !== Math.round((Number(actual.wallpaperRotation) || 0) * 1000)
            || Math.round(offsetX * 1000) !== Math.round((Number(actual.wallpaperOffsetX) || 0) * 1000)
            || Math.round(offsetY * 1000) !== Math.round((Number(actual.wallpaperOffsetY) || 0) * 1000)
            || (shown.wallpaperBlurBase === true && !shown.wallpaperBlurImage)
          )
          const pendingSplash = Boolean(splashPendingImage) && (
            Boolean(splashPendingImage.file)
            || Math.round(splashZoom * 1000) !== Math.round((Number(actual.splashScale) || 1) * 1000)
            || Math.round(splashRotation * 1000) !== Math.round((Number(actual.splashRotation) || 0) * 1000)
            || Math.round(splashOffsetX * 1000) !== Math.round((Number(actual.splashOffsetX) || 0) * 1000)
            || Math.round(splashOffsetY * 1000) !== Math.round((Number(actual.splashOffsetY) || 0) * 1000)
            || splashBlurBasePending !== (actual.splashBlurBase === true)
            || (splashBlurBasePending === true && !actual.splashBlurImage)
          )

          if (!ready) {
            return h('div', { className: 'ba-theme-settings' },
              h('style', null, CSS),
              h('p', { className: 'ba-theme-settings__intro' },
                t(snap.status === 'unavailable' ? 'unavailable' : 'loading')),
            )
          }

          const edit = (key, value) => {
            setNotice(null)
            setDraft((prev) => ({ ...(prev || actual), [key]: value }))
          }

          const persistFields = async (state, fields) => {
            for (const key of fields) {
              if (state[key] === actual[key]) continue
              const ok = await form.set(key, state[key])
              if (!ok) return false
            }
            return true
          }

          const persistState = (state) => persistFields(state, ALL_FIELDS)

          const applyThemeCss = async () => {
            try {
              await refreshThemeCss()
              return true
            } catch {
              return false
            }
          }
          const switchSection = (next) => {
            setSection(next)
            if (typeof requestAnimationFrame === 'function') {
              requestAnimationFrame(() => {
                const el = rootRef.current
                if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'start' })
              })
            }
          }

          const save = async () => {
            if (locked || uploading || videoUploading || blurring || splashUploading || splashBlurring
              || (!dirty && !pendingWallpaper && !pendingSplash)) return
            setBusy(true)
            setNotice(null)
            try {
              if (pendingWallpaper) {
                const ok = await insertPreview()
                if (!ok) return
              } else if (pendingSplash) {
                const accepted = await persistState(shown)
                if (!accepted) {
                  setNotice({ tone: 'error', text: t('failed') })
                  return
                }
                setDraft(null)
                await deleteReplacedMedia(actual, shown)
              } else {
                const accepted = await persistState(shown)
                if (!accepted) {
                  setNotice({ tone: 'error', text: t('failed') })
                  return
                }
                setDraft(null)
                const applied = await applyThemeCss()
                await deleteReplacedMedia(actual, shown)
                setNotice({
                  tone: applied ? 'ok' : 'error',
                  text: t(applied ? 'savedApplied' : 'savedRefreshFailed'),
                  reload: !applied,
                })
                return
              }
              if (pendingSplash) {
                const ok = await insertSplashPreview()
                if (!ok) return
              }
            } catch {
              setNotice({ tone: 'error', text: t('failed') })
            } finally {
              setBusy(false)
            }
          }

          const reset = async () => {
            if (locked || videoUploading || blurring || splashBlurring) return
            setBusy(true)
            setNotice(null)
            try {
              let accepted = true
              for (const key of ALL_FIELDS) {
                if (actual[key] === DEFAULTS[key]) continue
                const ok = await form.unset(key)
                if (!ok) {
                  accepted = false
                  break
                }
              }
              setDraft(null)
              if (accepted) {
                if (pendingImage && pendingImage.url) URL.revokeObjectURL(pendingImage.url)
                pointersRef.current.clear()
                gestureRef.current = null
                setPendingImage(null)
                if (splashPendingImage && splashPendingImage.url) URL.revokeObjectURL(splashPendingImage.url)
                splashPointersRef.current.clear()
                splashGestureRef.current = null
                videoPointersRef.current.clear()
                videoGestureRef.current = null
                setSplashPendingImage(null)
                setSplashBlurBasePending(false)
              }
              const applied = accepted ? await applyThemeCss() : false
              if (accepted) await deleteReplacedMedia(actual, DEFAULTS)
              setNotice({
                tone: accepted && applied ? 'ok' : 'error',
                text: t(accepted ? (applied ? 'resetDone' : 'savedRefreshFailed') : 'failed'),
                reload: accepted && !applied,
              })
            } catch {
              setNotice({ tone: 'error', text: t('failed') })
            } finally {
              setBusy(false)
            }
          }
          const resetField = async (key) => {
            if (locked || uploading || videoUploading || blurring || splashUploading || splashBlurring) return
            setBusy(true)
            setNotice(null)
            try {
              const ok = await form.set(key, DEFAULTS[key])
              if (!ok) {
                setNotice({ tone: 'error', text: t('failed') })
                return
              }
              setDraft((prev) => (prev ? { ...prev, [key]: DEFAULTS[key] } : prev))
              const applied = await applyThemeCss()
              if (MEDIA_FILE_FIELDS.includes(key)) {
                await deleteReplacedMedia(actual, { ...actual, [key]: DEFAULTS[key] })
              }
              setNotice({
                tone: applied ? 'ok' : 'error',
                text: t(applied ? 'resetItemDone' : 'savedRefreshFailed'),
                reload: !applied,
              })
            } catch {
              setNotice({ tone: 'error', text: t('failed') })
            } finally {
              setBusy(false)
            }
          }
          const resetControl = (key, control, labelKey, extraDisabled = false) => h('div', {
            className: 'ba-theme-settings__row-actions',
          },
          control,
          h('button', {
            type: 'button',
            className: 'ba-theme-settings__item-reset',
            disabled: locked || uploading || videoUploading || blurring || splashUploading || splashBlurring || extraDisabled
              || shown[key] === DEFAULTS[key],
            'aria-label': t('resetItem') + ' ' + t(labelKey),
            title: t('resetItem'),
            onClick: () => setResetConfirm({ type: 'item', key, labelKey }),
          }, t('resetItem')))

          const handleWallpaperFile = (file) => {
            if (!file) return
            setNotice(null)
            const url = URL.createObjectURL(file)
            const img = new Image()
            img.onload = () => {
              if (pendingImage && pendingImage.url) URL.revokeObjectURL(pendingImage.url)
              pointersRef.current.clear()
              gestureRef.current = null
              let sharpImg = img
              try { sharpImg = createFeatheredImage(img) || img } catch {}
              setPendingImage({ file, img, sharpImg, url })
              setZoom(1)
              setRotation(0)
              setOffsetX(0)
              setOffsetY(0)
            }
            img.onerror = () => {
              URL.revokeObjectURL(url)
              setNotice({ tone: 'error', text: t('imageLoadFailed') })
            }
            img.src = url
          }

          const handleVideoFile = (file) => {
            if (!file) return
            const ext = (file.name.match(/\.[a-zA-Z0-9]+$/) || [''])[0].toLowerCase()
            if (!['.mp4', '.webm'].includes(ext)) {
              setNotice({ tone: 'error', text: t('videoUnsupported') })
              return
            }
            if (locked || uploading || videoUploading || blurring || splashUploading || splashBlurring) return
            setNotice(null)
            setVideoUploading(true)
            uploadWallpaperBlob(file.name, file, file.type || (ext === '.mp4' ? 'video/mp4' : 'video/webm'))
              .then((data) => {
                if (pendingImage && pendingImage.url) URL.revokeObjectURL(pendingImage.url)
                pointersRef.current.clear()
                gestureRef.current = null
                setPendingImage(null)
                setDraft((prev) => ({
                  ...(prev || actual),
                  wallpaperVideo: data.value.path,
                  wallpaperMedia: 'video',
                  wallpaperImage: '',
                  wallpaperSource: '',
                  wallpaperBlurImage: '',
                  wallpaperVideoScale: 1,
                  wallpaperVideoRotation: 0,
                  wallpaperVideoOffsetX: 0,
                  wallpaperVideoOffsetY: 0,
                }))
                videoPointersRef.current.clear()
                videoGestureRef.current = null
                setNotice({ tone: 'ok', text: t('videoUploaded') })
              })
              .catch(() => setNotice({ tone: 'error', text: t('videoFailed') }))
              .finally(() => setVideoUploading(false))
          }

          const pickMainWallpaper = (event) => {
            const file = event.target.files && event.target.files[0]
            if (event.target) event.target.value = ''
            if (!file) return
            const ext = (file.name.match(/\.[a-zA-Z0-9]+$/) || [''])[0].toLowerCase()
            const type = file.type || ''
            if (['.mp4', '.webm'].includes(ext) || type.startsWith('video/')) {
              handleVideoFile(file)
              return
            }
            handleWallpaperFile(file)
          }

          const clearMainWallpaper = () => {
            if (pendingImage && pendingImage.url) URL.revokeObjectURL(pendingImage.url)
            pointersRef.current.clear()
            gestureRef.current = null
            setPendingImage(null)
            videoPointersRef.current.clear()
            videoGestureRef.current = null
            setDraft((prev) => ({
              ...(prev || actual),
              wallpaperImage: '',
              wallpaperSource: '',
              wallpaperVideo: '',
              wallpaperMedia: '',
              wallpaperBlurImage: '',
            }))
          }

          const splashSeed = (fromMainOnly = false) => {
            if (!fromMainOnly && shown.splashSource) {
              return {
                zoom: clamp(Number(shown.splashScale) || 1, 0.5, 3),
                rotation: wrapDeg(Number(shown.splashRotation) || 0),
                offsetX: clamp(Number(shown.splashOffsetX) || 0, -1, 1),
                offsetY: clamp(Number(shown.splashOffsetY) || 0, -1, 1),
                blurBase: shown.splashBlurBase === true,
              }
            }
            return {
              zoom: clamp(Number(shown.wallpaperScale) || 1, 0.5, 3),
              rotation: wrapDeg(Number(shown.wallpaperRotation) || 0),
              offsetX: clamp(Number(shown.wallpaperOffsetX) || 0, -1, 1),
              offsetY: clamp(Number(shown.wallpaperOffsetY) || 0, -1, 1),
              blurBase: shown.wallpaperBlurBase === true,
            }
          }

          const pickSplash = (event) => {
            const file = event.target.files && event.target.files[0]
            if (event.target) event.target.value = ''
            if (!file) return
            setNotice(null)
            const ext = (file.name.match(/\.[a-zA-Z0-9]+$/) || [''])[0].toLowerCase()
            if (!['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(ext)) {
              setNotice({ tone: 'error', text: t('imageLoadFailed') })
              return
            }
            const url = URL.createObjectURL(file)
            const img = new Image()
            img.onload = () => {
              if (splashPendingImage && splashPendingImage.url) URL.revokeObjectURL(splashPendingImage.url)
              splashPointersRef.current.clear()
              splashGestureRef.current = null
              let sharpImg = img
              try { sharpImg = createFeatheredImage(img) || img } catch {}
              setSplashPendingImage({ file, img, sharpImg, url, sourcePath: null })
              const seed = splashSeed(true)
              setSplashZoom(seed.zoom)
              setSplashRotation(seed.rotation)
              setSplashOffsetX(seed.offsetX)
              setSplashOffsetY(seed.offsetY)
              setSplashBlurBasePending(seed.blurBase)
            }
            img.onerror = () => {
              URL.revokeObjectURL(url)
              setNotice({ tone: 'error', text: t('imageLoadFailed') })
            }
            img.src = url
          }

          const clearSplash = () => {
            if (splashPendingImage && splashPendingImage.url) URL.revokeObjectURL(splashPendingImage.url)
            splashPointersRef.current.clear()
            splashGestureRef.current = null
            setSplashPendingImage(null)
            setSplashBlurBasePending(false)
            setDraft((prev) => ({
              ...(prev || actual),
              splashImage: '',
              splashSource: '',
              splashOffsetX: 0,
              splashOffsetY: 0,
              splashScale: 1,
              splashRotation: 0,
              splashBlurImage: '',
            }))
          }

          const cancelPreview = () => {
            if (pendingImage && pendingImage.url) URL.revokeObjectURL(pendingImage.url)
            pointersRef.current.clear()
            gestureRef.current = null
            setPendingImage(null)
          }

          const resetTransform = () => {
            setZoom(1)
            setRotation(0)
            setOffsetX(0)
            setOffsetY(0)
          }

          const cancelSplashPreview = () => {
            if (splashPendingImage && splashPendingImage.url) URL.revokeObjectURL(splashPendingImage.url)
            splashPointersRef.current.clear()
            splashGestureRef.current = null
            setSplashPendingImage(null)
            setSplashBlurBasePending(false)
          }

          const resetSplashTransform = () => {
            setSplashZoom(1)
            setSplashRotation(0)
            setSplashOffsetX(0)
            setSplashOffsetY(0)
          }

          const adjustSplashSource = () => {
            const source = shown.splashSource || shown.splashImage
            if (!source) return
            setNotice(null)
            const name = fileBaseName(source)
            const img = new Image()
            img.onload = () => {
              if (splashPendingImage && splashPendingImage.url) URL.revokeObjectURL(splashPendingImage.url)
              splashPointersRef.current.clear()
              splashGestureRef.current = null
              let sharpImg = img
              try { sharpImg = createFeatheredImage(img) || img } catch {}
              setSplashPendingImage({ file: null, img, sharpImg, url: null, sourcePath: source })
              const seed = splashSeed()
              setSplashZoom(seed.zoom)
              setSplashRotation(seed.rotation)
              setSplashOffsetX(seed.offsetX)
              setSplashOffsetY(seed.offsetY)
              setSplashBlurBasePending(seed.blurBase)
            }
            img.onerror = () => setNotice({ tone: 'error', text: t('imageLoadFailed') })
            img.src = '/chat-canvas/wallpaper?name=' + encodeURIComponent(name)
          }

          const adjustSource = () => {
            const source = shown.wallpaperSource
            if (!source) return
            setNotice(null)
            const name = fileBaseName(source)
            const img = new Image()
            img.onload = () => {
              if (pendingImage && pendingImage.url) URL.revokeObjectURL(pendingImage.url)
              pointersRef.current.clear()
              gestureRef.current = null
              let sharpImg = img
              try { sharpImg = createFeatheredImage(img) || img } catch {}
              setPendingImage({ file: null, img, sharpImg, url: null, sourcePath: source })
              setZoom(clamp(Number(shown.wallpaperScale) || 1, 0.5, 3))
              setRotation(wrapDeg(Number(shown.wallpaperRotation) || 0))
              setOffsetX(clamp(Number(shown.wallpaperOffsetX) || 0, -1, 1))
              setOffsetY(clamp(Number(shown.wallpaperOffsetY) || 0, -1, 1))
            }
            img.onerror = () => setNotice({ tone: 'error', text: t('imageLoadFailed') })
            img.src = '/chat-canvas/wallpaper?name=' + encodeURIComponent(name)
          }

          const ensureBlurBase = async () => {
            if (blurring) return
            const source = shown.wallpaperSource || shown.wallpaperImage
            if (!source) return
            setBlurring(true)
            setNotice(null)
            try {
              const img = pendingImage && pendingImage.img
                ? pendingImage.img
                : await loadImage('/chat-canvas/wallpaper?name=' + encodeURIComponent(fileBaseName(source)))
              const blob = await createBlurBase(
                img,
                viewportAspect(),
                Number(shown.wallpaperRotation) || 0,
                Number(shown.wallpaperScale) || 1,
                Number(shown.wallpaperOffsetX) || 0,
                Number(shown.wallpaperOffsetY) || 0,
              )
              if (!blob) throw new Error('toBlob failed')
              const data = await uploadWallpaperBlob('wallpaper-blur-' + Date.now() + '.png', blob, 'image/png')
              setDraft((prev) => ({ ...(prev || actual), wallpaperBlurImage: data.value.path }))
              setNotice({ tone: 'info', text: t('blurReady') })
            } catch {
              setNotice({ tone: 'error', text: t('blurFailed') })
            } finally {
              setBlurring(false)
            }
          }

          const ensureSplashBlurBase = async () => {
            if (splashBlurring) return
            const source = shown.splashSource || shown.splashImage
            if (!source) return
            setSplashBlurring(true)
            setNotice(null)
            try {
              const img = splashPendingImage && splashPendingImage.img
                ? splashPendingImage.img
                : await loadImage('/chat-canvas/wallpaper?name=' + encodeURIComponent(fileBaseName(source)))
              const blob = await createBlurBase(
                img,
                viewportAspect(),
                Number(shown.splashRotation) || 0,
                Number(shown.splashScale) || 1,
                Number(shown.splashOffsetX) || 0,
                Number(shown.splashOffsetY) || 0,
              )
              if (!blob) throw new Error('toBlob failed')
              const data = await uploadWallpaperBlob('splash-blur-' + Date.now() + '.png', blob, 'image/png')
              setDraft((prev) => ({ ...(prev || actual), splashBlurImage: data.value.path }))
              setNotice({ tone: 'info', text: t('blurReady') })
            } catch {
              setNotice({ tone: 'error', text: t('blurFailed') })
            } finally {
              setSplashBlurring(false)
            }
          }

          const toggleSplashBlurBase = () => {
            setNotice(null)
            if (splashPendingImage) {
              setSplashBlurBasePending((value) => !value)
              return
            }
            const next = shown.splashBlurBase !== true
            edit('splashBlurBase', next)
            if (next && !shown.splashBlurImage) ensureSplashBlurBase()
          }

          const insertPreview = async () => {
            if (!pendingImage || uploading || blurring) return false
            setUploading(true)
            setNotice(null)
            try {
              const aspect = viewportAspect()
              let outHeight = 2400
              let outWidth = Math.round(outHeight * aspect)
              if (outWidth > 1080) {
                outWidth = 1080
                outHeight = Math.round(outWidth / aspect)
              }
              outWidth = Math.max(2, outWidth)
              outHeight = Math.max(2, outHeight)
              const canvas = document.createElement('canvas')
              canvas.width = outWidth
              canvas.height = outHeight
              paintCover(canvas.getContext('2d'), pendingImage.sharpImg || pendingImage.img, outWidth, outHeight, zoom, rotation, offsetX, offsetY)
              const cropPromise = new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
                .then((blob) => {
                  if (!blob) throw new Error('toBlob failed')
                  return uploadWallpaperBlob('wallpaper-' + Date.now() + '.png', blob, 'image/png')
                })
              const sourcePromise = (async () => {
                if (pendingImage.sourcePath) return pendingImage.sourcePath
                if (!pendingImage.file) return ''
                try {
                  return (await uploadWallpaperBlob(
                    pendingImage.file.name || ('wallpaper-source-' + Date.now() + '.jpg'),
                    pendingImage.file,
                    pendingImage.file.type,
                  )).value.path
                } catch {
                  const sourceCanvas = document.createElement('canvas')
                  sourceCanvas.width = Math.max(1, pendingImage.img.width)
                  sourceCanvas.height = Math.max(1, pendingImage.img.height)
                  sourceCanvas.getContext('2d').drawImage(pendingImage.img, 0, 0)
                  const sourceBlob = await new Promise((resolve) => sourceCanvas.toBlob(resolve, 'image/png'))
                  if (!sourceBlob) throw new Error('toBlob failed')
                  return (await uploadWallpaperBlob(
                    'wallpaper-source-' + Date.now() + '.png', sourceBlob, 'image/png',
                  )).value.path
                }
              })()
              const blurPromise = shown.wallpaperBlurBase
                ? createBlurBase(pendingImage.img, aspect, rotation, zoom, offsetX, offsetY)
                  .then((blob) => {
                    if (!blob) throw new Error('toBlob failed')
                    return uploadWallpaperBlob('wallpaper-blur-' + Date.now() + '.png', blob, 'image/png')
                  })
                  .then((data) => ({ failed: false, path: data.value.path }))
                  .catch(() => ({ failed: true, path: '' }))
                : Promise.resolve({ failed: false, path: '' })
              const [cropResult, sourceResult, blurResult] = await Promise.allSettled([cropPromise, sourcePromise, blurPromise])
              if (cropResult.status !== 'fulfilled') throw cropResult.reason || new Error('upload failed')
              const cropData = cropResult.value
              const sourcePath = sourceResult.status === 'fulfilled' ? sourceResult.value : ''
              const blurPath = blurResult.status === 'fulfilled' ? blurResult.value.path : ''
              const blurFailed = blurResult.status === 'fulfilled' ? blurResult.value.failed : true
              const updates = {
                wallpaperImage: cropData.value.path,
                wallpaperSource: sourcePath,
                wallpaperOffsetX: Math.round(offsetX * 1000) / 1000,
                wallpaperOffsetY: Math.round(offsetY * 1000) / 1000,
                wallpaperScale: Math.round(zoom * 1000) / 1000,
                wallpaperRotation: Math.round(rotation * 1000) / 1000,
                wallpaperBlurImage: blurPath,
                wallpaperVideo: '',
                wallpaperMedia: 'image',
              }
              if (pendingImage.url) URL.revokeObjectURL(pendingImage.url)
              pointersRef.current.clear()
              gestureRef.current = null
              videoPointersRef.current.clear()
              videoGestureRef.current = null
              if (sourcePath) {
                setPendingImage((prev) => (prev ? { ...prev, file: null, url: null, sourcePath } : prev))
              } else {
                setPendingImage((prev) => (prev ? { ...prev, url: null } : prev))
              }
              const nextState = { ...shown, ...updates }
              let accepted = false
              try {
                accepted = await persistState(nextState)
              } catch {
                accepted = false
              }
              if (!accepted) {
                setDraft(nextState)
                setNotice({ tone: 'error', text: t('imageSavedFailed') })
                return false
              }
              setDraft(null)
              const applied = await applyThemeCss()
              await deleteReplacedMedia(actual, nextState)
              if (blurFailed) {
                setNotice({ tone: 'error', text: t('imageBlurFailed'), reload: !applied })
              } else {
                setNotice({
                  tone: applied ? 'ok' : 'error',
                  text: t(applied ? 'imageSaved' : 'savedRefreshFailed'),
                  reload: !applied,
                })
              }
              return true
            } catch {
              setNotice({ tone: 'error', text: t('imageFailed') })
              return false
            } finally {
              setUploading(false)
            }
          }

          const insertSplashPreview = async () => {
            if (!splashPendingImage || splashUploading || splashBlurring) return false
            setSplashUploading(true)
            setNotice(null)
            try {
              const aspect = viewportAspect()
              let outHeight = 2400
              let outWidth = Math.round(outHeight * aspect)
              if (outWidth > 1080) {
                outWidth = 1080
                outHeight = Math.round(outWidth / aspect)
              }
              outWidth = Math.max(2, outWidth)
              outHeight = Math.max(2, outHeight)
              const canvas = document.createElement('canvas')
              canvas.width = outWidth
              canvas.height = outHeight
              paintCover(
                canvas.getContext('2d'),
                splashPendingImage.sharpImg || splashPendingImage.img,
                outWidth,
                outHeight,
                splashZoom,
                splashRotation,
                splashOffsetX,
                splashOffsetY,
              )
              const cropPromise = new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
                .then((blob) => {
                  if (!blob) throw new Error('toBlob failed')
                  return uploadWallpaperBlob('splash-' + Date.now() + '.png', blob, 'image/png')
                })
              const sourcePromise = (async () => {
                if (splashPendingImage.sourcePath) return splashPendingImage.sourcePath
                if (!splashPendingImage.file) return ''
                try {
                  return (await uploadWallpaperBlob(
                    splashPendingImage.file.name || ('splash-source-' + Date.now() + '.jpg'),
                    splashPendingImage.file,
                    splashPendingImage.file.type,
                  )).value.path
                } catch {
                  const sourceCanvas = document.createElement('canvas')
                  sourceCanvas.width = Math.max(1, splashPendingImage.img.width)
                  sourceCanvas.height = Math.max(1, splashPendingImage.img.height)
                  sourceCanvas.getContext('2d').drawImage(splashPendingImage.img, 0, 0)
                  const sourceBlob = await new Promise((resolve) => sourceCanvas.toBlob(resolve, 'image/png'))
                  if (!sourceBlob) throw new Error('toBlob failed')
                  return (await uploadWallpaperBlob(
                    'splash-source-' + Date.now() + '.png', sourceBlob, 'image/png',
                  )).value.path
                }
              })()
              const blurPromise = splashBlurBasePending
                ? createBlurBase(
                  splashPendingImage.img,
                  aspect,
                  splashRotation,
                  splashZoom,
                  splashOffsetX,
                  splashOffsetY,
                )
                  .then((blob) => {
                    if (!blob) throw new Error('toBlob failed')
                    return uploadWallpaperBlob('splash-blur-' + Date.now() + '.png', blob, 'image/png')
                  })
                  .then((data) => ({ failed: false, path: data.value.path }))
                  .catch(() => ({ failed: true, path: '' }))
                : Promise.resolve({ failed: false, path: '' })
              const [cropResult, sourceResult, blurResult] = await Promise.allSettled([cropPromise, sourcePromise, blurPromise])
              if (cropResult.status !== 'fulfilled') throw cropResult.reason || new Error('upload failed')
              const cropData = cropResult.value
              const sourcePath = sourceResult.status === 'fulfilled' ? sourceResult.value : ''
              const blurPath = blurResult.status === 'fulfilled' ? blurResult.value.path : ''
              const blurFailed = blurResult.status === 'fulfilled' ? blurResult.value.failed : true
              const updates = {
                splashImage: cropData.value.path,
                splashSource: sourcePath,
                splashOffsetX: Math.round(splashOffsetX * 1000) / 1000,
                splashOffsetY: Math.round(splashOffsetY * 1000) / 1000,
                splashScale: Math.round(splashZoom * 1000) / 1000,
                splashRotation: Math.round(splashRotation * 1000) / 1000,
                splashBlurBase: splashBlurBasePending,
                splashBlurImage: blurPath,
              }
              const accepted = await persistFields({ ...shown, ...updates }, SPLASH_FIELDS)
              if (!accepted) {
                setNotice({ tone: 'error', text: t('imageSavedFailed') })
                return false
              }
              setDraft((prev) => (prev ? { ...prev, ...updates } : prev))
              if (splashPendingImage.url) URL.revokeObjectURL(splashPendingImage.url)
              splashPointersRef.current.clear()
              splashGestureRef.current = null
              setSplashPendingImage(null)
              setSplashBlurBasePending(false)
              const applied = await applyThemeCss()
              await deleteReplacedMedia(actual, { ...shown, ...updates })
              if (blurFailed) {
                setNotice({ tone: 'error', text: t('imageBlurFailed'), reload: !applied })
              } else {
                setNotice({
                  tone: applied ? 'ok' : 'error',
                  text: t(applied ? 'splashSaved' : 'savedRefreshFailed'),
                  reload: !applied,
                })
              }
              return true
            } catch {
              setNotice({ tone: 'error', text: t('splashFailed') })
              return false
            } finally {
              setSplashUploading(false)
            }
          }

          const snapshotPointers = () => {
            const entries = Array.from(pointersRef.current.entries())
            if (entries.length === 1) {
              const [id, point] = entries[0]
              gestureRef.current = { type: 'pan', id, x: point.x, y: point.y, offsetX, offsetY }
            } else if (entries.length >= 2) {
              const [[idA, a], [idB, b]] = entries
              gestureRef.current = {
                type: 'pinch',
                idA,
                idB,
                distance: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
                angle: Math.atan2(b.y - a.y, b.x - a.x),
                midX: (a.x + b.x) / 2,
                midY: (a.y + b.y) / 2,
                zoom,
                rotation,
                offsetX,
                offsetY,
              }
            } else {
              gestureRef.current = null
            }
          }

          const onPreviewPointerDown = (event) => {
            if (typeof event.button === 'number' && event.button !== 0) return
            try { event.currentTarget.setPointerCapture(event.pointerId) } catch {}
            pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
            snapshotPointers()
          }

          const onPreviewPointerMove = (event) => {
            if (!pointersRef.current.has(event.pointerId)) return
            pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
            const gesture = gestureRef.current
            if (!gesture) return
            const rect = event.currentTarget.getBoundingClientRect()
            const width = Math.max(1, rect.width)
            const height = Math.max(1, rect.height)
            if (gesture.type === 'pan') {
              const point = pointersRef.current.get(gesture.id)
              if (!point) return
              setOffsetX(clamp(gesture.offsetX + (point.x - gesture.x) / width, -1, 1))
              setOffsetY(clamp(gesture.offsetY + (point.y - gesture.y) / height, -1, 1))
              return
            }
            const a = pointersRef.current.get(gesture.idA)
            const b = pointersRef.current.get(gesture.idB)
            if (!a || !b) return
            const distance = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y))
            const angle = Math.atan2(b.y - a.y, b.x - a.x)
            const midX = (a.x + b.x) / 2
            const midY = (a.y + b.y) / 2
            setZoom(clamp(gesture.zoom * (distance / gesture.distance), 0.5, 3))
            setRotation(wrapDeg(gesture.rotation + ((angle - gesture.angle) * 180) / Math.PI))
            setOffsetX(clamp(gesture.offsetX + (midX - gesture.midX) / width, -1, 1))
            setOffsetY(clamp(gesture.offsetY + (midY - gesture.midY) / height, -1, 1))
          }

          const onPreviewPointerUp = (event) => {
            if (!pointersRef.current.has(event.pointerId)) return
            pointersRef.current.delete(event.pointerId)
            try { event.currentTarget.releasePointerCapture(event.pointerId) } catch {}
            snapshotPointers()
          }

          const snapshotSplashPointers = () => {
            const entries = Array.from(splashPointersRef.current.entries())
            if (entries.length === 1) {
              const [id, point] = entries[0]
              splashGestureRef.current = { type: 'pan', id, x: point.x, y: point.y, offsetX: splashOffsetX, offsetY: splashOffsetY }
            } else if (entries.length >= 2) {
              const [[idA, a], [idB, b]] = entries
              splashGestureRef.current = {
                type: 'pinch',
                idA,
                idB,
                distance: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
                angle: Math.atan2(b.y - a.y, b.x - a.x),
                midX: (a.x + b.x) / 2,
                midY: (a.y + b.y) / 2,
                zoom: splashZoom,
                rotation: splashRotation,
                offsetX: splashOffsetX,
                offsetY: splashOffsetY,
              }
            } else {
              splashGestureRef.current = null
            }
          }

          const onSplashPreviewPointerDown = (event) => {
            if (typeof event.button === 'number' && event.button !== 0) return
            try { event.currentTarget.setPointerCapture(event.pointerId) } catch {}
            splashPointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
            snapshotSplashPointers()
          }

          const onSplashPreviewPointerMove = (event) => {
            if (!splashPointersRef.current.has(event.pointerId)) return
            splashPointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
            const gesture = splashGestureRef.current
            if (!gesture) return
            const rect = event.currentTarget.getBoundingClientRect()
            const width = Math.max(1, rect.width)
            const height = Math.max(1, rect.height)
            if (gesture.type === 'pan') {
              const point = splashPointersRef.current.get(gesture.id)
              if (!point) return
              setSplashOffsetX(clamp(gesture.offsetX + (point.x - gesture.x) / width, -1, 1))
              setSplashOffsetY(clamp(gesture.offsetY + (point.y - gesture.y) / height, -1, 1))
              return
            }
            const a = splashPointersRef.current.get(gesture.idA)
            const b = splashPointersRef.current.get(gesture.idB)
            if (!a || !b) return
            const distance = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y))
            const angle = Math.atan2(b.y - a.y, b.x - a.x)
            const midX = (a.x + b.x) / 2
            const midY = (a.y + b.y) / 2
            setSplashZoom(clamp(gesture.zoom * (distance / gesture.distance), 0.5, 3))
            setSplashRotation(wrapDeg(gesture.rotation + ((angle - gesture.angle) * 180) / Math.PI))
            setSplashOffsetX(clamp(gesture.offsetX + (midX - gesture.midX) / width, -1, 1))
            setSplashOffsetY(clamp(gesture.offsetY + (midY - gesture.midY) / height, -1, 1))
          }

          const onSplashPreviewPointerUp = (event) => {
            if (!splashPointersRef.current.has(event.pointerId)) return
            splashPointersRef.current.delete(event.pointerId)
            try { event.currentTarget.releasePointerCapture(event.pointerId) } catch {}
            snapshotSplashPointers()
          }

          const applyVideoTransform = (updates) => {
            setNotice(null)
            setDraft((prev) => ({ ...(prev || actual), ...updates }))
          }
          const snapshotVideoPointers = () => {
            const entries = Array.from(videoPointersRef.current.entries())
            if (entries.length === 1) {
              const [id, point] = entries[0]
              videoGestureRef.current = {
                type: 'pan', id, x: point.x, y: point.y, offsetX: videoOffsetX, offsetY: videoOffsetY,
              }
            } else if (entries.length >= 2) {
              const [[idA, a], [idB, b]] = entries
              videoGestureRef.current = {
                type: 'pinch',
                idA,
                idB,
                distance: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
                angle: Math.atan2(b.y - a.y, b.x - a.x),
                midX: (a.x + b.x) / 2,
                midY: (a.y + b.y) / 2,
                zoom: videoScale,
                rotation: videoRotation,
                offsetX: videoOffsetX,
                offsetY: videoOffsetY,
              }
            } else {
              videoGestureRef.current = null
            }
          }
          const onVideoPointerDown = (event) => {
            if (typeof event.button === 'number' && event.button !== 0) return
            if (locked || uploading || videoUploading) return
            try { event.currentTarget.setPointerCapture(event.pointerId) } catch {}
            videoPointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
            snapshotVideoPointers()
          }
          const onVideoPointerMove = (event) => {
            if (!videoPointersRef.current.has(event.pointerId)) return
            videoPointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
            const gesture = videoGestureRef.current
            if (!gesture) return
            const rect = event.currentTarget.getBoundingClientRect()
            const width = Math.max(1, rect.width)
            const height = Math.max(1, rect.height)
            if (gesture.type === 'pan') {
              const point = videoPointersRef.current.get(gesture.id)
              if (!point) return
              applyVideoTransform({
                wallpaperVideoOffsetX: Math.round(clamp(gesture.offsetX + (point.x - gesture.x) / width, -1, 1) * 1000) / 1000,
                wallpaperVideoOffsetY: Math.round(clamp(gesture.offsetY + (point.y - gesture.y) / height, -1, 1) * 1000) / 1000,
              })
              return
            }
            const a = videoPointersRef.current.get(gesture.idA)
            const b = videoPointersRef.current.get(gesture.idB)
            if (!a || !b) return
            const distance = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y))
            const angle = Math.atan2(b.y - a.y, b.x - a.x)
            const midX = (a.x + b.x) / 2
            const midY = (a.y + b.y) / 2
            applyVideoTransform({
              wallpaperVideoScale: Math.round(clamp(gesture.zoom * (distance / gesture.distance), 0.5, 3) * 1000) / 1000,
              wallpaperVideoRotation: Math.round(wrapDeg(gesture.rotation + ((angle - gesture.angle) * 180) / Math.PI) * 1000) / 1000,
              wallpaperVideoOffsetX: Math.round(clamp(gesture.offsetX + (midX - gesture.midX) / width, -1, 1) * 1000) / 1000,
              wallpaperVideoOffsetY: Math.round(clamp(gesture.offsetY + (midY - gesture.midY) / height, -1, 1) * 1000) / 1000,
            })
          }
          const onVideoPointerUp = (event) => {
            if (!videoPointersRef.current.has(event.pointerId)) return
            videoPointersRef.current.delete(event.pointerId)
            try { event.currentTarget.releasePointerCapture(event.pointerId) } catch {}
            snapshotVideoPointers()
          }
          const resetVideoTransform = () => {
            applyVideoTransform({
              wallpaperVideoScale: 1,
              wallpaperVideoRotation: 0,
              wallpaperVideoOffsetX: 0,
              wallpaperVideoOffsetY: 0,
            })
          }

          const savedImageUrl = shown.wallpaperImage
            ? '/chat-canvas/wallpaper?name=' + encodeURIComponent(fileBaseName(shown.wallpaperImage))
            : ''
          const savedBlurUrl = shown.wallpaperBlurBase && shown.wallpaperBlurImage
            ? '/chat-canvas/wallpaper?name=' + encodeURIComponent(fileBaseName(shown.wallpaperBlurImage))
            : ''
          const videoName = fileBaseName(shown.wallpaperVideo)
          const videoUrl = videoName
            ? '/chat-canvas/wallpaper?name=' + encodeURIComponent(videoName)
            : ''
          const videoScale = clamp(Number(shown.wallpaperVideoScale) || 1, 0.5, 3)
          const videoRotation = Number(shown.wallpaperVideoRotation) || 0
          const videoOffsetX = clamp(Number(shown.wallpaperVideoOffsetX) || 0, -1, 1)
          const videoOffsetY = clamp(Number(shown.wallpaperVideoOffsetY) || 0, -1, 1)
          const videoStageAspect = viewportAspect()
          const videoBoxStyle = videoAspect && videoAspect > 0
            ? (videoAspect > videoStageAspect
              ? { height: '100%', width: (videoAspect / videoStageAspect * 100) + '%' }
              : { width: '100%', height: (videoStageAspect / videoAspect * 100) + '%' })
            : { width: '100%', height: '100%' }
          const videoBackdropFrameOn = shown.wallpaperVideoBackdropFrame !== false
          const videoBackdropColor = normalizeHex(shown.wallpaperVideoBackdropColor) || DEFAULTS.wallpaperVideoBackdropColor
          const imageName = pendingImage && pendingImage.file && pendingImage.file.name
            ? pendingImage.file.name
            : fileBaseName(shown.wallpaperImage)
          const mainWallpaperName = mainWallpaperMedia === 'video'
            ? videoName
            : mainWallpaperMedia === 'image' ? imageName : ''
          const splashName = fileBaseName(shown.splashImage)
          const splashUrl = splashName
            ? '/chat-canvas/wallpaper?name=' + encodeURIComponent(splashName)
            : ''
          const splashSavedBlurUrl = shown.splashBlurBase && shown.splashBlurImage
            ? '/chat-canvas/wallpaper?name=' + encodeURIComponent(fileBaseName(shown.splashBlurImage))
            : ''
          const splashDisplayName = splashPendingImage && splashPendingImage.file && splashPendingImage.file.name
            ? splashPendingImage.file.name
            : splashName
          const splashBlurOn = splashPendingImage ? splashBlurBasePending : shown.splashBlurBase === true
          const cardOpacity = Number.isFinite(Number(shown.assistantCardOpacity))
            ? clamp(Number(shown.assistantCardOpacity), 0, 1)
            : DEFAULTS.assistantCardOpacity
          const composerOpacity = Number.isFinite(Number(shown.composerOpacity))
            ? clamp(Number(shown.composerOpacity), 0, 1)
            : DEFAULTS.composerOpacity
          const rawCardPaddingScale = Number(shown.assistantCardPaddingScale)
          const cardPaddingScale = Number.isFinite(rawCardPaddingScale)
            ? clamp(rawCardPaddingScale, 0, 2)
            : DEFAULTS.assistantCardPaddingScale
          const cardOn = shown.assistantCardEnabled !== false && cardOpacity > 0
          const cardPreviewVisible = shown.assistantCardEnabled !== false
          const cardColor = normalizeHex(shown.assistantCardColor) || DEFAULTS.assistantCardColor
          const cardBackground = rgbaFromHex(cardColor, cardOpacity)
          const previewCardStyle = (ink) => ({
            '--ba-card-opacity': String(cardOpacity),
            '--ba-card-ink': ink,
            background: cardOn ? cardBackground : 'transparent',
            ...(cardOn ? {} : { borderColor: 'transparent', boxShadow: 'none' }),
          })
          const previewCards = [
            {
              key: 'user',
              className: 'ba-preview-guide__card ba-preview-guide__card--user',
              title: t('userPreviewTitle'),
              text: t('userPreviewText'),
              style: previewCardStyle(normalizeHex(shown.textPrimary) || DEFAULTS.textPrimary),
            },
            {
              key: 'process',
              className: 'ba-preview-guide__card ba-preview-guide__card--reasoning',
              title: t('reasoningPreviewTitle'),
              text: t('reasoningPreviewText'),
              style: previewCardStyle(normalizeHex(shown.textSecondary) || DEFAULTS.textSecondary),
            },
            {
              key: 'answer',
              className: 'ba-preview-guide__card',
              title: t('cardPreviewTitle'),
              text: t('cardPreviewText'),
              style: previewCardStyle(normalizeHex(shown.textPrimary) || DEFAULTS.textPrimary),
            },
          ]
          const cardPreviewStyle = savedImageUrl
            ? {
              '--ba-card-pad-scale': String(cardPaddingScale),
              backgroundImage: savedBlurUrl
                ? 'url("' + savedImageUrl + '"), url("' + savedBlurUrl + '")'
                : 'url("' + savedImageUrl + '")',
              backgroundSize: savedBlurUrl ? 'cover, cover' : 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            }
            : {
              '--ba-card-pad-scale': String(cardPaddingScale),
              backgroundImage: 'linear-gradient(135deg, #dbe4ee, #94a8bd 55%, #d7b7a5)',
            }

          const confirmResetAction = () => {
            const pending = resetConfirm
            setResetConfirm(null)
            if (!pending) return
            if (pending.type === 'all') reset()
            else resetField(pending.key)
          }
          const resetOverlay = resetConfirm ? h('div', {
            className: 'ba-color-picker',
            onClick: () => setResetConfirm(null),
          }, h('div', {
            className: 'ba-color-picker__panel',
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': t('resetConfirmTitle'),
            onClick: (event) => event.stopPropagation(),
          },
          h('div', { className: 'ba-color-picker__head' },
            h('div', { className: 'ba-color-picker__title' }, t('resetConfirmTitle')),
            h('button', {
              type: 'button',
              className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
              onClick: () => setResetConfirm(null),
            }, t('cancel')),
          ),
          resetConfirm.type === 'item' && h('div', {
            className: 'ba-theme-settings__label',
            style: { marginBottom: 6 },
          }, t(resetConfirm.labelKey)),
          h('p', {
            className: 'ba-theme-settings__hint',
            style: { margin: '0 0 14px' },
          }, t(resetConfirm.type === 'all' ? 'resetConfirmAll' : 'resetConfirmItem')),
          h('div', {
            className: 'ba-theme-settings__preview-actions',
            style: { justifyContent: 'flex-end' },
          },
          h('button', {
            type: 'button',
            className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
            onClick: () => setResetConfirm(null),
          }, t('cancel')),
          h('button', {
            type: 'button',
            className: 'ba-theme-settings__btn ba-theme-settings__btn--primary',
            disabled: locked,
            onClick: confirmResetAction,
          }, t('resetConfirmAction')),
          ))) : null
          const resetPortal = resetOverlay && createPortal && typeof document !== 'undefined'
            ? createPortal(resetOverlay, document.body)
            : resetOverlay

          const activeUi = {
            bg: shown.uiBg,
            card: shown.uiCard,
            border: shown.uiBorder,
            hover: shown.uiHover,
            selected: shown.uiSelected,
          }
          const uiColors = uiPalette(activeUi, shown.linkColor)
          const textColors = {
            primary: normalizeHex(shown.textPrimary) || DEFAULTS.textPrimary,
            secondary: normalizeHex(shown.textSecondary) || DEFAULTS.textSecondary,
            onColor: normalizeHex(shown.textOnColor) || DEFAULTS.textOnColor,
          }
          const dialogCss = `.ba-theme-settings,.ba-color-picker,.ba-info-dialog{--ba-bg:${uiColors.bg} !important;--ba-ink:${textColors.primary} !important;--ba-muted:${textColors.secondary} !important;--ba-line:${uiColors.line} !important;--ba-line-strong:${uiColors.lineStrong} !important;--ba-field:${uiColors.field} !important;--ba-surface:${uiColors.surface} !important;--ba-accent:${uiColors.accent} !important;--ba-accent-ink:${textColors.onColor} !important;--ba-danger:${textColors.secondary} !important}`
          const paletteTierRows = [
            ['uiTierBg', 'uiBg', 'bg'],
            ['uiTierCard', 'uiCard', 'card'],
            ['uiTierBorder', 'uiBorder', 'border'],
            ['uiTierHover', 'uiHover', 'hover'],
            ['uiTierSelected', 'uiSelected', 'selected'],
          ].map(([tierKey, fieldKey, presetKey]) => {
            const value = normalizeHex(shown[fieldKey]) || PAGE_COLOR_DEFAULTS[presetKey]
            return h('div', { key: tierKey, className: 'ba-theme-settings__row' },
              h('div', null,
                h('div', { className: 'ba-theme-settings__label' }, t(tierKey)),
                h('div', { className: 'ba-theme-settings__hint' }, t(tierKey + 'Hint')),
              ),
              resetControl(fieldKey, h(ColorField, {
                value,
                label: t(tierKey),
                disabled: locked,
                onChange: (next) => edit(fieldKey, next),
                t,
              }), fieldKey),
            )
          })
          const pageColors = {
            bg: normalizeHex(shown.uiBg) || PAGE_COLOR_DEFAULTS.bg,
            card: normalizeHex(shown.uiCard) || PAGE_COLOR_DEFAULTS.card,
            border: normalizeHex(shown.uiBorder) || PAGE_COLOR_DEFAULTS.border,
            hover: normalizeHex(shown.uiHover) || PAGE_COLOR_DEFAULTS.hover,
            selected: normalizeHex(shown.uiSelected) || PAGE_COLOR_DEFAULTS.selected,
          }
          const linkColor = normalizeHex(shown.linkColor) || DEFAULTS.linkColor
          const textColorPreview = h('div', {
            className: 'ba-card-preview__stage ba-color-preview-stage ba-color-preview-stage--chat',
            style: cardPreviewStyle,
          },
          h('div', { className: 'ba-card-preview__stack' },
            h('div', {
              className: 'ba-preview-guide__card ba-preview-guide__card--user',
              style: previewCardStyle(textColors.primary),
            },
            h('div', { className: 'ba-preview-guide__card-text' }, t('textPreviewUser'))),
            h('div', {
              className: 'ba-preview-guide__card ba-preview-guide__card--reasoning',
              style: previewCardStyle(textColors.secondary),
            },
            h('div', { className: 'ba-preview-guide__card-text' }, t('fontPreviewStatus'))),
            h('div', {
              className: 'ba-preview-guide__card',
              style: previewCardStyle(textColors.primary),
            },
            h('div', { className: 'ba-preview-guide__card-text' }, t('fontPreviewReply')),
            h('div', { className: 'ba-color-preview__linkrow' },
              h('span', { className: 'ba-font-preview__link', style: { color: linkColor } }, t('textPreviewLink')))),
            h('div', {
              className: 'ba-font-preview__composer',
              style: previewCardStyle(textColors.primary),
            },
            h('span', { style: { color: textColors.secondary } }, t('fontPreviewPlaceholder')),
            h('span', {
              className: 'ba-color-preview__send',
              style: { background: linkColor, color: textColors.onColor },
            }, t('textPreviewSend')))))
          const pageColorPreview = h('div', {
            className: 'ba-card-preview__stage ba-color-preview-stage',
            style: cardPreviewStyle,
          },
          h('div', {
            className: 'ba-page-preview',
            style: { background: pageColors.bg, color: textColors.primary, borderColor: pageColors.border },
          },
          h('div', {
            className: 'ba-page-preview__head',
            style: { borderBottomColor: pageColors.border },
          },
          h('span', { className: 'ba-page-preview__title' }, t('pagePreviewMockTitle')),
          h('span', { style: { color: textColors.secondary } }, '×')),
          h('div', {
            className: 'ba-page-preview__tabs',
            style: { borderBottomColor: pageColors.border },
          },
          h('span', {
            className: 'ba-page-preview__tab',
            style: { background: pageColors.card, color: textColors.secondary },
          }, t('pagePreviewTabAgent')),
          h('span', {
            className: 'ba-page-preview__tab',
            style: { background: pageColors.card, color: textColors.secondary },
          }, t('pagePreviewTabRemote')),
          h('span', {
            className: 'ba-page-preview__tab',
            style: { background: pageColors.selected, color: textColors.primary },
          }, t('pagePreviewTabCanvas'))),
          h('div', { className: 'ba-page-preview__body' },
            h('div', { className: 'ba-page-preview__title' }, t('title')),
            h('div', { style: { color: textColors.secondary } }, t('colorsTitle')),
            h('div', {
              className: 'ba-page-preview__card',
              style: { background: pageColors.card, borderColor: pageColors.border },
            },
            h('div', {
              className: 'ba-page-preview__row',
              style: { background: pageColors.hover, color: textColors.primary },
            }, t('pagePreviewCard')),
            h('div', { style: { color: textColors.secondary } }, t('pagePreviewHint')),
            h('span', {
              className: 'ba-page-preview__btn',
              style: { background: uiColors.accent, color: textColors.onColor },
            }, t('save'))))))
          const navTabs = activeSection === 'image'
            ? [['main', 'wallpaperTabMain'], ['splash', 'wallpaperTabSplash']]
            : activeSection === 'colors'
              ? [['text', 'colorTabText'], ['page', 'colorTabPage']]
              : []
          const activeNavTab = activeSection === 'image' ? imageTab : colorTab
          const helpDialog = h('div', {
            className: 'ba-info-dialog',
            role: 'presentation',
            onClick: () => setHelpOpen(false),
          },
          h('div', {
            className: 'ba-info-dialog__panel',
            role: 'dialog',
            'aria-modal': 'true',
            'aria-labelledby': 'ba-info-title',
            onClick: (event) => event.stopPropagation(),
          },
          h('div', { className: 'ba-info-dialog__head' },
            h('h3', { id: 'ba-info-title', className: 'ba-info-dialog__title' }, t('helpTitle')),
            h('button', {
              type: 'button',
              className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
              'aria-label': t('helpClose'),
              onClick: () => setHelpOpen(false),
            }, '✕'),
          ),
          h('div', { className: 'ba-info-dialog__body' },
            h('p', null, t('helpIntro')),
            h('ul', null,
              h('li', null, t('helpWallpaper')),
              h('li', null, t('helpCard')),
              h('li', null, t('helpColors')),
              h('li', null, t('helpDisplay')),
            ),
            h('p', null, t('helpFooter')),
          )))
          const helpPortal = helpOpen
            ? (createPortal && typeof document !== 'undefined' ? createPortal(helpDialog, document.body) : helpDialog)
            : null

          return h('div', { ref: rootRef, className: 'ba-theme-settings' },
            h('style', null, CSS),
            h('style', null, dialogCss),
            resetPortal,
            helpPortal,
            h('header', null,
              h('div', { className: 'ba-theme-settings__title-row' },
                h('h2', { className: 'ba-theme-settings__title' }, t('title')),
                h('button', {
                  type: 'button',
                  className: 'ba-theme-settings__help',
                  'aria-label': t('help'),
                  title: t('help'),
                  onClick: () => setHelpOpen(true),
                }, '?'),
              ),
            ),
            h('div', { className: 'ba-theme-settings__layout' },
              h('aside', { className: 'ba-theme-settings__nav' },
                h('nav', { className: 'ba-theme-settings__nav-list', 'aria-label': t('navLabel') },
                  ...SECTIONS.map(([id, labelKey]) => h('button', {
                    key: id,
                    type: 'button',
                    className: 'ba-theme-settings__nav-item' + (activeSection === id ? ' ba-theme-settings__nav-item--active' : ''),
                    'aria-current': activeSection === id ? 'page' : undefined,
                    onClick: () => switchSection(id),
                  }, t(labelKey))),
                ),
                navTabs.length > 0 && h('div', { className: 'ba-theme-settings__nav-children' },
                  ...navTabs.map(([tab, tabLabel]) => h('button', {
                    key: tab,
                    type: 'button',
                    className: 'ba-theme-settings__nav-subitem'
                      + (activeNavTab === tab ? ' ba-theme-settings__nav-subitem--active' : ''),
                    'aria-current': activeNavTab === tab ? 'page' : undefined,
                    onClick: () => {
                      if (activeSection === 'image') setImageTab(tab)
                      else setColorTab(tab)
                      switchSection(activeSection)
                    },
                  }, t(tabLabel)))),
                h('div', { className: 'ba-theme-settings__nav-actions' },
                  h('button', {
                    type: 'button',
                    className: 'ba-theme-settings__btn ba-theme-settings__btn--primary',
                    disabled: locked || uploading || videoUploading || splashUploading || splashBlurring || (!dirty && !pendingWallpaper && !pendingSplash) || blurring,
                    onClick: save,
                  }, busy ? t('saving') : t('save')),
                  h('button', {
                    type: 'button',
                    className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
                    disabled: locked || videoUploading || !overridden || blurring || splashUploading || splashBlurring,
                    onClick: () => setResetConfirm({ type: 'all' }),
                  }, t('reset')),
                ),
                !snap.writable && h('p', { className: 'ba-theme-settings__notice' }, t('readOnly')),
                notice && h('p', {
                  className: 'ba-theme-settings__notice' + (notice.tone === 'ok' ? ' ba-theme-settings__notice--ok' : '')
                    + (notice.tone === 'error' ? ' ba-theme-settings__notice--error' : ''),
                }, notice.text,
                  notice.reload && h('button', {
                    type: 'button',
                    className: 'ba-theme-settings__link',
                    style: { marginLeft: '8px' },
                    onClick: () => window.location.reload(),
                  }, t('reload'))),
              ),
              h('div', { className: 'ba-theme-settings__content' },
            h('section', { className: 'ba-theme-settings__group', 'aria-labelledby': 'ba-theme-colors', style: activeSection === 'colors' ? undefined : { display: 'none' } },
              h('h3', { id: 'ba-theme-colors', className: 'ba-theme-settings__group-title' }, t('colorsTitle')),
              h('div', {
                className: 'ba-theme-settings__color-panel',
                style: colorTab === 'text' ? undefined : { display: 'none' },
              },
              h('p', { className: 'ba-theme-settings__group-hint' }, t('fontColorsHint')),
              h('div', { className: 'ba-color-preview-block' },
                h('div', { className: 'ba-theme-settings__label' }, t('textPreviewTitle')),
                textColorPreview,
                h('div', { className: 'ba-theme-settings__hint' }, t('colorPreviewHint')),
              ),
              ...COLOR_FIELDS.map((key) => h('div', { key, className: 'ba-theme-settings__row' },
                h('div', null,
                  h('div', { className: 'ba-theme-settings__label' }, t(key)),
                  h('div', { className: 'ba-theme-settings__hint' }, t(key + 'Hint')),
                ),
                resetControl(key, h(ColorField, {
                  value: shown[key] || DEFAULTS[key],
                  label: t(key),
                  disabled: locked,
                  onChange: (value) => edit(key, value),
                  t,
                }), key),
              ))),
            ),
            h('section', { className: 'ba-theme-settings__group', 'aria-labelledby': 'ba-theme-image', style: activeSection === 'image' && imageTab === 'main' ? undefined : { display: 'none' } },
              h('h3', { id: 'ba-theme-image', className: 'ba-theme-settings__group-title' }, t('imageTitle')),
              h('p', { className: 'ba-theme-settings__group-hint' }, t('imageHint')),
              h('div', { className: 'ba-theme-settings__row' },
                h('div', null,
                  h('div', { className: 'ba-theme-settings__label' }, t('wallpaperMain')),
                  h('div', { className: 'ba-theme-settings__hint' }, mainWallpaperName || t('noWallpaper')),
                ),
                h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
                  h('button', {
                    type: 'button',
                    className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
                    disabled: locked || uploading || videoUploading || blurring || splashUploading || splashBlurring,
                    onClick: () => mediaFileRef.current && mediaFileRef.current.click(),
                  }, uploading || videoUploading ? t('uploading') : t('insertMainWallpaper')),
                  (mainWallpaperName || pendingImage) && h('button', {
                    type: 'button',
                    className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
                    disabled: locked || uploading || videoUploading || blurring || splashUploading || splashBlurring,
                    onClick: clearMainWallpaper,
                  }, t('removeWallpaper')),
                  (() => {
                    const input = h('input', {
                      ref: mediaFileRef,
                      type: 'file',
                      multiple: true,
                      style: { display: 'none' },
                      onChange: pickMainWallpaper,
                    })
                    return createPortal && typeof document !== 'undefined'
                      ? createPortal(input, document.body)
                      : input
                  })(),
                ),
              ),
              mainWallpaperMedia === 'video' && h(React.Fragment, null,
              videoUrl && h('div', { className: 'ba-theme-settings__preview' },
                h('div', {
                  className: 'ba-theme-settings__preview-stage',
                  style: {
                    width: 'min(100%, 280px)',
                    aspectRatio: String(videoStageAspect),
                    overflow: 'hidden',
                    background: videoBackdropColor,
                    touchAction: 'none',
                    cursor: 'grab',
                  },
                  onPointerDown: onVideoPointerDown,
                  onPointerMove: onVideoPointerMove,
                  onPointerUp: onVideoPointerUp,
                  onPointerCancel: onVideoPointerUp,
                }, videoBackdropFrameOn && videoFrame && h('img', {
                  src: videoFrame,
                  alt: '',
                  'aria-hidden': 'true',
                  style: {
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    filter: 'blur(24px)',
                    transform: 'scale(1.1)',
                    pointerEvents: 'none',
                  },
                }), h('video', {
                  src: videoUrl,
                  muted: true,
                  autoPlay: true,
                  loop: true,
                  playsInline: true,
                  preload: 'metadata',
                  onLoadedMetadata: (event) => {
                    const target = event.currentTarget
                    const aspect = target.videoWidth / target.videoHeight
                    if (Number.isFinite(aspect) && aspect > 0) setVideoAspect(aspect)
                  },
                  onLoadedData: (event) => {
                    const frame = captureVideoFrame(event.currentTarget)
                    if (frame) setVideoFrame(frame)
                  },
                  'aria-label': t('videoPreview'),
                  style: {
                    ...videoBoxStyle,
                    position: 'absolute',
                    left: (50 + videoOffsetX * 100) + '%',
                    top: (50 + videoOffsetY * 100) + '%',
                    objectFit: 'contain',
                    transform: 'translate(-50%, -50%) rotate(' + videoRotation + 'deg) scale(' + videoScale + ')',
                    pointerEvents: 'none',
                  },
                }), h(PreviewGuide, {
                  guide,
                  label: t('mainVisualArea'),
                  showBottom: !desktopViewport,
                  showFrame: !desktopViewport,
                })),
                h('div', { className: 'ba-theme-settings__preview-controls' },
                  h('div', { className: 'ba-theme-settings__label' }, t('videoPreview')),
                  h('div', { className: 'ba-theme-settings__hint' }, t('videoHint')),
                  h('div', { className: 'ba-theme-settings__hint' }, t('videoGestureHint')),
                  !desktopViewport && h('div', { className: 'ba-theme-settings__hint' }, t('guideHint')),
                  h('div', { className: 'ba-theme-settings__preview-actions' },
                    h('button', {
                      type: 'button',
                      className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
                      disabled: locked || uploading || videoUploading,
                      onClick: () => applyVideoTransform({ wallpaperVideoRotation: (videoRotation + 90) % 360 }),
                    }, t('rotate')),
                    h('button', {
                      type: 'button',
                      className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
                      disabled: locked || uploading || videoUploading,
                      onClick: resetVideoTransform,
                    }, t('adjustSource')),
                  ),
                  h('div', { className: 'ba-theme-settings__label' }, t('videoRotation') + ' ' + Math.round(videoRotation) + '°'),
                  resetControl('wallpaperVideoRotation', h('input', {
                    type: 'range',
                    className: 'ba-theme-settings__range',
                    min: 0,
                    max: 360,
                    step: 1,
                    value: videoRotation,
                    disabled: locked || uploading || videoUploading,
                    'aria-label': t('videoRotation'),
                    onChange: (event) => {
                      const value = Number(event.target.value)
                      if (Number.isFinite(value)) edit('wallpaperVideoRotation', Math.round(clamp(value, 0, 360)))
                    },
                  }), 'videoRotation'),
                  h('div', { className: 'ba-theme-settings__label' }, t('videoScale') + ' ' + Math.round(videoScale * 100) + '%'),
                  resetControl('wallpaperVideoScale', h('input', {
                    type: 'range',
                    className: 'ba-theme-settings__range',
                    min: 0.5,
                    max: 3,
                    step: 0.01,
                    value: videoScale,
                    disabled: locked || uploading || videoUploading,
                    'aria-label': t('videoScale'),
                    onChange: (event) => {
                      const value = Number(event.target.value)
                      if (Number.isFinite(value)) edit('wallpaperVideoScale', Math.round(clamp(value, 0.5, 3) * 100) / 100)
                    },
                  }), 'videoScale'),
                ),
              ),
              videoUrl && h('div', { className: 'ba-theme-settings__row' },
                h('div', null,
                  h('div', { className: 'ba-theme-settings__label' }, t('videoBackdropFrame')),
                  h('div', { className: 'ba-theme-settings__hint' }, t('videoBackdropFrameHint')),
                ),
                resetControl('wallpaperVideoBackdropFrame', h('button', {
                  type: 'button',
                  role: 'switch',
                  'aria-checked': videoBackdropFrameOn,
                  'aria-label': t('videoBackdropFrame'),
                  className: 'ba-theme-settings__switch',
                  disabled: locked || uploading || videoUploading,
                  onClick: () => edit('wallpaperVideoBackdropFrame', !videoBackdropFrameOn),
                }, h('span', { className: 'ba-theme-settings__knob' })), 'videoBackdropFrame'),
              ),
              videoUrl && h('div', { className: 'ba-theme-settings__row' },
                h('div', null,
                  h('div', { className: 'ba-theme-settings__label' }, t('videoBackdropColor')),
                  h('div', { className: 'ba-theme-settings__hint' }, t('videoBackdropColorHint')),
                ),
                resetControl('wallpaperVideoBackdropColor', h(ColorField, {
                  value: videoBackdropColor,
                  label: t('videoBackdropColor'),
                  disabled: locked,
                  onChange: (value) => edit('wallpaperVideoBackdropColor', value),
                  t,
                }), 'videoBackdropColor'),
              ),
              ),
              mainWallpaperMedia === 'image' && (pendingImage || savedImageUrl) && h('div', { className: 'ba-theme-settings__preview' },
                pendingImage
                  ? h('div', { className: 'ba-theme-settings__preview-stage' },
                    h('canvas', {
                      ref: previewRef,
                      className: 'ba-theme-settings__preview-canvas',
                      style: {
                        backgroundImage: shown.wallpaperBlurBase && savedBlurUrl && !pendingImage.file
                          ? 'url("' + savedBlurUrl + '")'
                          : 'none',
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        touchAction: 'none',
                        cursor: 'grab',
                      },
                      'aria-label': t('imagePreview'),
                      onPointerDown: onPreviewPointerDown,
                      onPointerMove: onPreviewPointerMove,
                      onPointerUp: onPreviewPointerUp,
                      onPointerCancel: onPreviewPointerUp,
                    }),
                    h(PreviewGuide, {
                      guide,
                      label: t('mainVisualArea'),
                      showBottom: !desktopViewport,
                      showFrame: !desktopViewport,
                    }),
                  )
                  : h('div', {
                    className: 'ba-theme-settings__static-preview',
                    style: {
                      backgroundImage: savedBlurUrl ? 'url("' + savedBlurUrl + '")' : 'none',
                    },
                  }, h('img', {
                    className: 'ba-theme-settings__preview-image',
                    src: savedImageUrl,
                    alt: t('imagePreview'),
                  }), h(PreviewGuide, {
                    guide,
                    label: t('mainVisualArea'),
                    showBottom: !desktopViewport,
                    showFrame: !desktopViewport,
                  })),
                h('div', { className: 'ba-theme-settings__preview-controls' },
                  h('div', { className: 'ba-theme-settings__label' }, t('imagePreview')),
                  h('div', { className: 'ba-theme-settings__hint' }, pendingImage ? t('previewHint') : t('staticPreviewHint')),
                  !desktopViewport && h('div', { className: 'ba-theme-settings__hint' }, t('guideHint')),
                  pendingImage && h('div', { className: 'ba-theme-settings__label' }, t('zoom') + ' ' + Math.round(zoom * 100) + '%'),
                  pendingImage && h('input', {
                    type: 'range',
                    className: 'ba-theme-settings__range',
                    min: 0.5,
                    max: 3,
                    step: 0.01,
                    value: zoom,
                    disabled: uploading,
                    'aria-label': t('zoom'),
                    onChange: (event) => setZoom(Number(event.target.value)),
                  }),
                  h('div', { className: 'ba-theme-settings__preview-actions' },
                    pendingImage
                      ? h(React.Fragment, null,
                        h('button', {
                          key: 'rotate',
                          type: 'button',
                          className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
                          disabled: uploading,
                          onClick: () => setRotation((value) => (value + 90) % 360),
                        }, t('rotate') + ' ' + rotation + '°'),
                        h('button', {
                          key: 'reset',
                          type: 'button',
                          className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
                          disabled: uploading,
                          onClick: resetTransform,
                        }, t('resetTransform')),
                        h('button', {
                          key: 'cancel',
                          type: 'button',
                          className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
                          disabled: uploading,
                          onClick: cancelPreview,
                        }, t('cancel')),
                        h('button', {
                          key: 'apply',
                          type: 'button',
                          className: 'ba-theme-settings__btn ba-theme-settings__btn--primary',
                          disabled: uploading || blurring || splashUploading || splashBlurring,
                          onClick: insertPreview,
                        }, uploading ? t('uploading') : t('applyImage')),
                      )
                      : (shown.wallpaperSource && h('button', {
                        type: 'button',
                        className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
                        disabled: locked || uploading || blurring || splashUploading || splashBlurring,
                        onClick: adjustSource,
                      }, t('adjustSource'))),
                  ),
                ),
              ),
              mainWallpaperMedia === 'image' && h('div', { className: 'ba-theme-settings__row' },
                h('div', null,
                  h('div', { className: 'ba-theme-settings__label' }, t('blurBase')),
                  h('div', { className: 'ba-theme-settings__hint' }, blurring ? t('blurring') : t('blurBaseHint')),
                ),
                resetControl('wallpaperBlurBase', h('button', {
                  type: 'button',
                  role: 'switch',
                  'aria-checked': shown.wallpaperBlurBase === true,
                  'aria-label': t('blurBase'),
                  className: 'ba-theme-settings__switch',
                  disabled: locked || uploading || blurring || splashUploading || splashBlurring,
                  onClick: () => {
                    const next = shown.wallpaperBlurBase !== true
                    edit('wallpaperBlurBase', next)
                    if (next && !shown.wallpaperBlurImage && !pendingImage) ensureBlurBase()
                  },
                }, h('span', { className: 'ba-theme-settings__knob' })), 'blurBase'),
              ),
            ),
            h('section', { className: 'ba-theme-settings__group', 'aria-labelledby': 'ba-theme-splash', style: activeSection === 'image' && imageTab === 'splash' ? undefined : { display: 'none' } },
              h('h3', { id: 'ba-theme-splash', className: 'ba-theme-settings__group-title' }, t('splashTitle')),
              h('p', { className: 'ba-theme-settings__group-hint' }, t('splashHint')),
              h('div', { className: 'ba-theme-settings__row' },
                h('div', null,
                  h('div', { className: 'ba-theme-settings__label' }, t('splashImage')),
                  h('div', { className: 'ba-theme-settings__hint' }, splashDisplayName || t('splashEmpty')),
                ),
                h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
                  h('button', {
                    type: 'button',
                    className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
                    disabled: locked || uploading || blurring || splashUploading || splashBlurring,
                    onClick: () => splashFileRef.current && splashFileRef.current.click(),
                  }, splashUploading ? t('splashUploading') : t('splashUpload')),
                  !splashPendingImage && (shown.splashSource || shown.splashImage) && h('button', {
                    type: 'button',
                    className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
                    disabled: locked || uploading || blurring || splashUploading || splashBlurring,
                    onClick: adjustSplashSource,
                  }, t('adjustSource')),
                  (splashDisplayName || splashPendingImage) && h('button', {
                    type: 'button',
                    className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
                    disabled: locked || uploading || blurring || splashUploading || splashBlurring,
                    onClick: clearSplash,
                  }, t('splashRemove')),
                  (() => {
                    const input = h('input', {
                      ref: splashFileRef,
                      type: 'file',
                      multiple: true,
                      style: { display: 'none' },
                      onChange: pickSplash,
                    })
                    return createPortal && typeof document !== 'undefined'
                      ? createPortal(input, document.body)
                      : input
                  })(),
                ),
              ),
              (splashPendingImage || splashUrl) && h('div', { className: 'ba-theme-settings__preview' },
                splashPendingImage
                  ? h('div', { className: 'ba-theme-settings__preview-stage' },
                    h('canvas', {
                      ref: splashPreviewRef,
                      className: 'ba-theme-settings__preview-canvas',
                      style: {
                        backgroundColor: '#000',
                        backgroundImage: splashBlurOn && splashSavedBlurUrl && !splashPendingImage.file
                          ? 'url("' + splashSavedBlurUrl + '")'
                          : 'none',
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        touchAction: 'none',
                        cursor: 'grab',
                      },
                      'aria-label': t('splashPreview'),
                      onPointerDown: onSplashPreviewPointerDown,
                      onPointerMove: onSplashPreviewPointerMove,
                      onPointerUp: onSplashPreviewPointerUp,
                      onPointerCancel: onSplashPreviewPointerUp,
                    }),
                  )
                  : h('div', {
                    className: 'ba-theme-settings__static-preview',
                    style: {
                      backgroundColor: '#000',
                      backgroundImage: splashSavedBlurUrl ? 'url("' + splashSavedBlurUrl + '")' : 'none',
                    },
                  }, h('img', {
                    className: 'ba-theme-settings__preview-image',
                    src: splashUrl,
                    alt: t('splashPreview'),
                    draggable: false,
                  })),
                h('div', { className: 'ba-theme-settings__preview-controls' },
                  h('div', { className: 'ba-theme-settings__label' }, t('splashPreview')),
                  h('div', { className: 'ba-theme-settings__hint' },
                    splashPendingImage
                      ? t('previewHint')
                      : t(shown.splashSource ? 'splashStaticPreviewHint' : 'splashInheritHint')),
                  splashPendingImage && h('div', { className: 'ba-theme-settings__label' }, t('zoom') + ' ' + Math.round(splashZoom * 100) + '%'),
                  splashPendingImage && h('input', {
                    type: 'range',
                    className: 'ba-theme-settings__range',
                    min: 0.5,
                    max: 3,
                    step: 0.01,
                    value: splashZoom,
                    disabled: splashUploading || splashBlurring,
                    'aria-label': t('zoom'),
                    onChange: (event) => setSplashZoom(Number(event.target.value)),
                  }),
                  h('div', { className: 'ba-theme-settings__preview-actions' },
                    splashPendingImage
                      ? h(React.Fragment, null,
                        h('button', {
                          key: 'rotate',
                          type: 'button',
                          className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
                          disabled: splashUploading || splashBlurring,
                          onClick: () => setSplashRotation((value) => (value + 90) % 360),
                        }, t('rotate') + ' ' + splashRotation + '°'),
                        h('button', {
                          key: 'reset',
                          type: 'button',
                          className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
                          disabled: splashUploading || splashBlurring,
                          onClick: resetSplashTransform,
                        }, t('resetTransform')),
                        h('button', {
                          key: 'cancel',
                          type: 'button',
                          className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
                          disabled: splashUploading || splashBlurring,
                          onClick: cancelSplashPreview,
                        }, t('cancel')),
                        h('button', {
                          key: 'apply',
                          type: 'button',
                          className: 'ba-theme-settings__btn ba-theme-settings__btn--primary',
                          disabled: splashUploading || splashBlurring || uploading || blurring,
                          onClick: insertSplashPreview,
                        }, splashUploading ? t('uploading') : t('applyImage')),
                      )
                      : ((shown.splashSource || shown.splashImage) && h('button', {
                        type: 'button',
                        className: 'ba-theme-settings__btn ba-theme-settings__btn--secondary',
                        disabled: locked || uploading || blurring || splashUploading || splashBlurring,
                        onClick: adjustSplashSource,
                      }, t('adjustSource'))),
                  ),
                ),
              ),
              h('div', { className: 'ba-theme-settings__row' },
                h('div', null,
                  h('div', { className: 'ba-theme-settings__label' }, t('splashBlurBase')),
                  h('div', { className: 'ba-theme-settings__hint' }, splashBlurring ? t('blurring') : t('splashBlurBaseHint')),
                ),
                resetControl('splashBlurBase', h('button', {
                  type: 'button',
                  role: 'switch',
                  'aria-checked': splashBlurOn,
                  'aria-label': t('splashBlurBase'),
                  className: 'ba-theme-settings__switch',
                  disabled: locked || uploading || blurring || splashUploading || splashBlurring,
                  onClick: toggleSplashBlurBase,
                }, h('span', { className: 'ba-theme-settings__knob' })), 'splashBlurBase'),
              ),
              h('div', { className: 'ba-theme-settings__row' },
                h('div', null,
                  h('div', { className: 'ba-theme-settings__label' }, t('splashOnEnter')),
                  h('div', { className: 'ba-theme-settings__hint' }, t('splashOnEnterHint')),
                ),
                resetControl('splashOnEnter', h('button', {
                  type: 'button',
                  role: 'switch',
                  'aria-checked': shown.splashOnEnter !== false,
                  'aria-label': t('splashOnEnter'),
                  className: 'ba-theme-settings__switch',
                  disabled: locked,
                  onClick: () => edit('splashOnEnter', shown.splashOnEnter === false),
                }, h('span', { className: 'ba-theme-settings__knob' })), 'splashOnEnter'),
              ),
            ),
            h('section', { className: 'ba-theme-settings__group', 'aria-labelledby': 'ba-theme-card', style: activeSection === 'card' ? undefined : { display: 'none' } },
              h('h3', { id: 'ba-theme-card', className: 'ba-theme-settings__group-title' }, t('assistantCardTitle')),
              h('p', { className: 'ba-theme-settings__group-hint' }, t('assistantCardHint')),
              h('div', { className: 'ba-theme-settings__row' },
                h('div', null,
                  h('div', { className: 'ba-theme-settings__label' }, t('assistantCardEnabled')),
                  h('div', { className: 'ba-theme-settings__hint' }, t('assistantCardEnabledHint')),
                ),
                resetControl('assistantCardEnabled', h('button', {
                  type: 'button',
                  role: 'switch',
                  'aria-checked': shown.assistantCardEnabled !== false,
                  'aria-label': t('assistantCardEnabled'),
                  className: 'ba-theme-settings__switch',
                  disabled: locked,
                  onClick: () => edit('assistantCardEnabled', shown.assistantCardEnabled === false),
                }, h('span', { className: 'ba-theme-settings__knob' })), 'assistantCardEnabled'),
              ),
              h('div', { className: 'ba-card-preview' },
                h('div', { className: 'ba-theme-settings__label' }, t('cardPreviewLabel')),
                h('div', { className: 'ba-card-preview__stage', style: cardPreviewStyle },
                  cardPreviewVisible && h('div', { className: 'ba-card-preview__stack' }, renderPreviewCards(previewCards)),
                ),
                h('div', { className: 'ba-theme-settings__hint' }, t('cardPreviewHint')),
              ),
              h('div', { className: 'ba-card-primary' },
                h('div', { className: 'ba-card-primary__item' },
                  h('div', { className: 'ba-theme-settings__label' },
                    t('assistantCardPaddingScale') + ' ' + Math.round(cardPaddingScale * 100) + '%'),
                  resetControl('assistantCardPaddingScale', h('input', {
                    type: 'range',
                    className: 'ba-theme-settings__range',
                    min: 0,
                    max: 2,
                    step: 0.05,
                    value: cardPaddingScale,
                    disabled: locked || shown.assistantCardEnabled === false,
                    'aria-label': t('assistantCardPaddingScale'),
                    onChange: (event) => {
                      const value = Number(event.target.value)
                      if (Number.isFinite(value)) edit('assistantCardPaddingScale', Math.round(clamp(value, 0, 2) * 100) / 100)
                    },
                  }), 'assistantCardPaddingScale', shown.assistantCardEnabled === false),
                  h('div', { className: 'ba-theme-settings__hint' }, t('assistantCardPaddingScaleHint')),
                ),
                h('div', { className: 'ba-card-primary__item' },
                  h('div', { className: 'ba-theme-settings__label' },
                    t('assistantCardOpacity') + ' ' + Math.round(cardOpacity * 100) + '%'),
                  resetControl('assistantCardOpacity', h('input', {
                    type: 'range',
                    className: 'ba-theme-settings__range',
                    min: 0,
                    max: 1,
                    step: 0.01,
                    value: cardOpacity,
                    disabled: locked || shown.assistantCardEnabled === false,
                    'aria-label': t('assistantCardOpacity'),
                    onChange: (event) => {
                      const value = Number(event.target.value)
                      if (Number.isFinite(value)) edit('assistantCardOpacity', Math.round(clamp(value, 0, 1) * 100) / 100)
                    },
                  }), 'assistantCardOpacity', shown.assistantCardEnabled === false),
                  h('div', { className: 'ba-theme-settings__hint' }, t('assistantCardOpacityHint')),
                ),
              ),
              h('div', { className: 'ba-theme-settings__row' },
                h('div', null,
                  h('div', { className: 'ba-theme-settings__label' }, t('assistantCardColor')),
                  h('div', { className: 'ba-theme-settings__hint' }, t('assistantCardColorHint')),
                ),
                resetControl('assistantCardColor', h(ColorField, {
                  value: cardColor,
                  label: t('assistantCardColor'),
                  disabled: locked || shown.assistantCardEnabled === false,
                  onChange: (value) => edit('assistantCardColor', value),
                  t,
                }), 'assistantCardColor', shown.assistantCardEnabled === false),
              ),
              h('div', { className: 'ba-theme-settings__row' },
                h('div', null,
                  h('div', { className: 'ba-theme-settings__label' },
                    t('composerOpacity') + ' ' + Math.round(composerOpacity * 100) + '%'),
                  h('div', { className: 'ba-theme-settings__hint' }, t('composerOpacityHint')),
                ),
                resetControl('composerOpacity', h('input', {
                  type: 'range',
                  className: 'ba-theme-settings__range',
                  min: 0,
                  max: 1,
                  step: 0.01,
                  value: composerOpacity,
                  disabled: locked,
                  'aria-label': t('composerOpacity'),
                  onChange: (event) => {
                    const value = Number(event.target.value)
                    if (Number.isFinite(value)) edit('composerOpacity', Math.round(clamp(value, 0, 1) * 100) / 100)
                  },
                }), 'composerOpacity'),
              ),
            ),
            h('section', { className: 'ba-theme-settings__group', 'aria-labelledby': 'ba-theme-palette', style: activeSection === 'colors' && colorTab === 'page' ? undefined : { display: 'none' } },
              h('h3', { id: 'ba-theme-palette', className: 'ba-theme-settings__group-title' }, t('uiPaletteTitle')),
              h('p', { className: 'ba-theme-settings__group-hint' }, t('uiPaletteHint')),
              h('div', { className: 'ba-color-preview-block' },
                h('div', { className: 'ba-theme-settings__label' }, t('pagePreviewTitle')),
                pageColorPreview,
                h('div', { className: 'ba-theme-settings__hint' }, t('colorPreviewHint')),
              ),
              ...paletteTierRows,
            ),
            h('section', { className: 'ba-theme-settings__group', 'aria-labelledby': 'ba-theme-mask', style: activeSection === 'mask' ? undefined : { display: 'none' } },
              h('div', { className: 'ba-theme-settings__row ba-theme-settings__master' },
                h('div', null,
                  h('div', { className: 'ba-theme-settings__label' }, t('wallpaperOn')),
                  h('div', { className: 'ba-theme-settings__hint' }, t('wallpaperOnHint')),
                ),
                resetControl('wallpaperOn', h('button', {
                  type: 'button',
                  role: 'switch',
                  'aria-checked': shown.wallpaperOn !== false,
                  'aria-label': t('wallpaperOn'),
                  className: 'ba-theme-settings__switch',
                  disabled: locked,
                  onClick: () => edit('wallpaperOn', shown.wallpaperOn === false),
                }, h('span', { className: 'ba-theme-settings__knob' })), 'wallpaperOn'),
              ),
              h('h3', { id: 'ba-theme-mask', className: 'ba-theme-settings__group-title' }, t('maskTitle')),
              h('p', { className: 'ba-theme-settings__group-hint' }, t('maskHint')),
              h('div', { className: 'ba-theme-settings__row' },
                h('div', null,
                  h('div', { className: 'ba-theme-settings__label' }, t('maskTopEnabled')),
                  h('div', { className: 'ba-theme-settings__hint' }, t('maskTopEnabledHint')),
                ),
                resetControl('maskTopEnabled', h('button', {
                  type: 'button',
                  role: 'switch',
                  'aria-checked': shown.maskTopEnabled === true,
                  'aria-label': t('maskTopEnabled'),
                  className: 'ba-theme-settings__switch',
                  disabled: locked,
                  onClick: () => edit('maskTopEnabled', shown.maskTopEnabled !== true),
                }, h('span', { className: 'ba-theme-settings__knob' })), 'maskTopEnabled'),
              ),
              h('div', { className: 'ba-theme-settings__row' },
                h('div', { className: 'ba-theme-settings__label' }, t('maskColor')),
                resetControl('maskColor', h(ColorField, {
                  value: shown.maskColor || DEFAULTS.maskColor,
                  label: t('maskColor'),
                  disabled: locked || shown.maskTopEnabled !== true,
                  onChange: (value) => edit('maskColor', value),
                  t,
                }), 'maskColor', shown.maskTopEnabled !== true),
              ),
              h('div', { className: 'ba-theme-settings__row' },
                h('div', null,
                  h('div', { className: 'ba-theme-settings__label' },
                    t('maskIntensity') + ' ' + Math.round((Number(shown.maskIntensity) || 0) * 100) + '%'),
                  h('div', { className: 'ba-theme-settings__hint' }, t('maskIntensityHint')),
                ),
                resetControl('maskIntensity', h('input', {
                  type: 'range',
                  className: 'ba-theme-settings__range',
                  min: 0,
                  max: 1,
                  step: 0.01,
                  value: Number(shown.maskIntensity) || 0,
                  disabled: locked || shown.maskTopEnabled !== true,
                  'aria-label': t('maskIntensity'),
                  onChange: (event) => {
                    const value = Number(event.target.value)
                    if (Number.isFinite(value)) edit('maskIntensity', Math.round(clamp(value, 0, 1) * 100) / 100)
                  },
                }), 'maskIntensity', shown.maskTopEnabled !== true),
              ),
              h('div', { className: 'ba-theme-settings__row' },
                h('div', null,
                  h('div', { className: 'ba-theme-settings__label' }, t('maskExtent')),
                  h('div', { className: 'ba-theme-settings__hint' }, t('maskExtentHint')),
                ),
                resetControl('maskExtent', h('input', {
                  type: 'number',
                  className: 'ba-theme-settings__number',
                  min: 0,
                  max: 400,
                  step: 1,
                  value: shown.maskExtent,
                  disabled: locked || shown.maskTopEnabled !== true,
                  'aria-label': t('maskExtent'),
                  onChange: (event) => {
                    const value = Number(event.target.value)
                    if (Number.isFinite(value)) edit('maskExtent', Math.round(clamp(value, 0, 400)))
                  },
                }), 'maskExtent', shown.maskTopEnabled !== true),
              ),
            ),
              ),
            ),
          )
        }

        function BaVideoWallpaper() {
          const [snap, setSnap] = useState(() => form.getSnapshot())
          const [videoAspect, setVideoAspect] = useState(null)
          const [vpAspect, setVpAspect] = useState(() => viewportAspect())
          const [videoFailed, setVideoFailed] = useState(false)
          const [videoFrame, setVideoFrame] = useState('')
          const videoRef = useRef(null)
          useEffect(() => form.subscribe(() => setSnap(form.getSnapshot())), [])
          useEffect(() => {
            const update = () => setVpAspect(viewportAspect())
            update()
            if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
              window.addEventListener('resize', update)
              return () => window.removeEventListener('resize', update)
            }
          }, [])
          const actual = { ...DEFAULTS, ...(snap && snap.value ? snap.value : {}) }
          const name = fileBaseName(actual.wallpaperVideo)
          const url = snap && snap.status === 'ready' && actual.wallpaperOn !== false && actual.wallpaperMedia !== 'image' && name
            ? '/chat-canvas/wallpaper?name=' + encodeURIComponent(name)
            : ''
          const sharpName = fileBaseName(actual.wallpaperImage)
          const sharpImageUrl = snap && snap.status === 'ready' && actual.wallpaperOn !== false && sharpName
            ? '/chat-canvas/wallpaper?name=' + encodeURIComponent(sharpName)
            : ''
          const videoBackdropColor = normalizeHex(actual.wallpaperVideoBackdropColor) || DEFAULTS.wallpaperVideoBackdropColor
          const videoFrameEnabled = actual.wallpaperVideoBackdropFrame !== false
          const rotation = Number(actual.wallpaperVideoRotation) || 0
          const scale = clamp(Number(actual.wallpaperVideoScale) || 1, 0.5, 3)
          const offsetX = clamp(Number(actual.wallpaperVideoOffsetX) || 0, -1, 1)
          const offsetY = clamp(Number(actual.wallpaperVideoOffsetY) || 0, -1, 1)
          const boxStyle = videoAspect && videoAspect > 0
            ? (videoAspect > vpAspect
              ? { height: '100dvh', width: (videoAspect / vpAspect * 100) + 'vw' }
              : { width: '100vw', height: (vpAspect / videoAspect * 100) + 'dvh' })
            : { width: '100vw', height: '100dvh' }

          useEffect(() => {
            const video = videoRef.current
            if (!video) return
            const sync = () => {
              video.muted = true
              video.volume = 0
              if (document.hidden) {
                video.pause()
                return
              }
              const playing = video.play()
              if (playing && typeof playing.catch === 'function') playing.catch(() => {})
            }
            sync()
            document.addEventListener('visibilitychange', sync)
            return () => document.removeEventListener('visibilitychange', sync)
          }, [url])
          useEffect(() => { setVideoFailed(false) }, [url])
          useEffect(() => { setVideoFrame('') }, [url])

          if (!url) return null
          const video = videoFailed ? null : h('video', {
            key: url,
            ref: videoRef,
            src: url,
            muted: true,
            autoPlay: true,
            loop: true,
            playsInline: true,
            preload: 'metadata',
            disablePictureInPicture: true,
            onLoadedMetadata: (event) => {
              const target = event.currentTarget
              const aspect = target.videoWidth / target.videoHeight
              if (Number.isFinite(aspect) && aspect > 0) setVideoAspect(aspect)
            },
            onError: () => setVideoFailed(true),
            onLoadedData: (event) => {
              const frame = captureVideoFrame(event.currentTarget)
              if (frame) setVideoFrame(frame)
            },
            'aria-hidden': 'true',
            tabIndex: -1,
            style: {
              ...boxStyle,
              position: 'fixed',
              left: (50 + offsetX * 100) + '%',
              top: (50 + offsetY * 100) + '%',
              objectFit: 'contain',
              transform: 'translate(-50%, -50%) rotate(' + rotation + 'deg) scale(' + scale + ')',
              zIndex: -1,
              pointerEvents: 'none',
            },
          })
          const frameBackdrop = !videoFailed && videoFrameEnabled && videoFrame
          const backdropUrl = videoFailed ? sharpImageUrl : (frameBackdrop ? videoFrame : '')
          const solidBackdrop = h('div', {
            key: 'video-backdrop-solid',
            'aria-hidden': 'true',
            style: {
              position: 'fixed',
              inset: 0,
              background: videoBackdropColor,
              zIndex: -3,
              pointerEvents: 'none',
            },
          })
          const fallbackImage = backdropUrl ? h('img', {
            key: 'image-fallback',
            src: backdropUrl,
            alt: '',
            'aria-hidden': 'true',
            style: {
              position: 'fixed',
              left: 0,
              top: 0,
              width: '100vw',
              height: '100dvh',
              objectFit: 'cover',
              filter: frameBackdrop ? 'blur(24px)' : undefined,
              transform: frameBackdrop ? 'scale(1.1)' : undefined,
              zIndex: -2,
              pointerEvents: 'none',
            },
          }) : null
          const nodes = [solidBackdrop, fallbackImage, video].filter(Boolean)
          if (nodes.length === 0) return null
          const layers = h(React.Fragment, null, ...nodes)
          return createPortal && typeof document !== 'undefined'
            ? createPortal(layers, document.body)
            : layers
        }

        function BaSplashOverlay() {
          const [snap, setSnap] = useState(() => form.getSnapshot())
          const [visible, setVisible] = useState(false)
          const initialCheckedRef = useRef(false)
          const phaseRef = useRef(null)
          const splashRef = useRef('')
          const enabledRef = useRef(true)
          const splashOnEnterRef = useRef(true)

          useEffect(() => form.subscribe(() => setSnap(form.getSnapshot())), [])

          const actual = { ...DEFAULTS, ...(snap && snap.value ? snap.value : {}) }
          const splashName = fileBaseName(actual.splashImage)
          splashRef.current = splashName
          enabledRef.current = actual.wallpaperOn !== false
          splashOnEnterRef.current = actual.splashOnEnter !== false

          useEffect(() => {
            if (initialCheckedRef.current || !snap || snap.status !== 'ready') return
            initialCheckedRef.current = true
            if (splashName && actual.wallpaperOn !== false && actual.splashOnEnter !== false) setVisible(true)
          }, [snap, splashName])

          useEffect(() => {
            if (!splashName || actual.wallpaperOn === false || actual.splashOnEnter === false) setVisible(false)
          }, [splashName, actual.wallpaperOn, actual.splashOnEnter])

          useEffect(() => {
            if (typeof document === 'undefined' || typeof MutationObserver !== 'function') return
            let raf = 0
            const readPhase = () => {
              const el = document.querySelector('[data-conversation-content]')
              return el ? el.getAttribute('data-content-phase') : null
            }
            const check = () => {
              raf = 0
              const phase = readPhase()
              if (!phase) return
              if (phaseRef.current === null) {
                phaseRef.current = phase
                return
              }
              if (phase === phaseRef.current) return
              phaseRef.current = phase
              if (phase === 'hero' && splashRef.current && enabledRef.current && splashOnEnterRef.current) setVisible(true)
            }
            const schedule = () => {
              if (raf) return
              if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(check)
              else check()
            }
            check()
            const observer = new MutationObserver(schedule)
            observer.observe(document.body, {
              subtree: true,
              childList: true,
              attributes: true,
              attributeFilter: ['data-content-phase'],
            })
            return () => {
              observer.disconnect()
              if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf)
            }
          }, [])

          if (!visible || !splashName) return null
          const src = '/chat-canvas/wallpaper?name=' + encodeURIComponent(splashName)
          const splashBlurName = actual.splashBlurBase === true ? fileBaseName(actual.splashBlurImage) : ''
          const splashBlurSrc = splashBlurName
            ? '/chat-canvas/wallpaper?name=' + encodeURIComponent(splashBlurName)
            : ''
          const dismiss = (event) => {
            if (event) event.stopPropagation()
            setVisible(false)
          }
          return h('div', {
            className: 'ba-splash',
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': t('splashTitle'),
            onClick: dismiss,
            tabIndex: -1,
            style: {
              position: 'fixed',
              inset: 0,
              zIndex: 10000,
              backgroundColor: '#000',
              backgroundImage: splashBlurSrc ? 'url("' + splashBlurSrc + '")' : 'none',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
              backgroundAttachment: 'fixed',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              pointerEvents: 'auto',
              cursor: 'pointer',
              touchAction: 'none',
            },
          },
          h('img', {
            src,
            alt: '',
            draggable: false,
            onError: () => setVisible(false),
            style: { display: 'block', width: '100%', height: '100%', objectFit: 'cover' },
          }),
          h('button', {
            type: 'button',
            onClick: dismiss,
            style: {
              position: 'absolute',
              bottom: 'max(24px, env(safe-area-inset-bottom))',
              left: '50%',
              transform: 'translateX(-50%)',
              padding: '10px 20px',
              border: '1px solid rgba(255,255,255,.55)',
              borderRadius: '999px',
              background: 'rgba(0,0,0,.52)',
              color: '#fff',
              font: 'inherit',
              fontSize: '14px',
              lineHeight: '20px',
              cursor: 'pointer',
              backdropFilter: 'blur(6px)',
            },
          }, t('splashEnter')))
        }

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'chat-canvas.video',
          order: 900,
        }, BaVideoWallpaper))

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'chat-canvas.splash',
          order: 1000,
        }, BaSplashOverlay))

        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: 'chat-canvas',
          order: 60,
        }, ChatCanvasSettingsIcon))

        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'chat-canvas',
          order: 60,
          label: () => t('title'),
          locale: NS,
        }, BaThemeSettings))
      },
    }
  },
})
