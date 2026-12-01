export default async function menuedits(prefix, botName = "MeuBot", userName = "Usuário", {
    header = `╭═══🩵˚₊\n║ 𝐎ʟᴀ́, #user#!\n╚══ 𝐎 ǫᴜᴇ ᴅᴇsᴇᴊᴀ ⁉️\n┆ 『𝐑𝐢𝐦𝐮𝐫𝐮』 🔷`,
    menuTopBorder = "╭─⊰⟡",
    bottomBorder = "╚════💠🔷💠════╝",
    menuTitleIcon = "🔷",
    menuItemIcon = "⏤͟͟͞͞💠ྀི",
    separatorIcon = "⏤͟͟͞͞",
    middleBorder = "┆"
} = {}) {
    const formattedHeader = header.replace(/#user#/g, userName);
    return `${formattedHeader}

${menuTopBorder}${separatorIcon} *MENU EDITS*
${middleBorder}
${middleBorder}${menuItemIcon}${prefix}jornal
${middleBorder}${menuItemIcon}${prefix}cinema
${middleBorder}${menuItemIcon}${prefix}blackwhite
${middleBorder}${menuItemIcon}${prefix}desfoque
${middleBorder}${menuItemIcon}${prefix}wojakreaction
${middleBorder}${menuItemIcon}${prefix}camera
${bottomBorder}`;
}