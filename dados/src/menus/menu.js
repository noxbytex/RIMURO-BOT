export default async function menu(prefix, botName = "MeuBot", userName = "Usuário", {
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

${menuTopBorder}${separatorIcon} *MENU PRINCIPAL*
${middleBorder}
${middleBorder}${menuItemIcon}${prefix}menudown
${middleBorder}${menuItemIcon}${prefix}menuadm
${middleBorder}${menuItemIcon}${prefix}menubn
${middleBorder}${menuItemIcon}${prefix}menudono
${middleBorder}${menuItemIcon}${prefix}menumemb
${middleBorder}${menuItemIcon}${prefix}ferramentas
${middleBorder}${menuItemIcon}${prefix}menufig
${middleBorder}${menuItemIcon}${prefix}alteradores
${middleBorder}${menuItemIcon}${prefix}menurpg
${middleBorder}${menuItemIcon}${prefix}menuvip
${bottomBorder}`;
}