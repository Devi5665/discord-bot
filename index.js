const {
  Client,
  GatewayIntentBits,
  Partials,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  EmbedBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle
} = require('discord.js');

// 🔌 Подключаем express для веб-сервера
const express = require('express');
const app = express();

// 🌐 Веб-сервер: держит бота включённым (запускаем СРАЗУ)
app.get('/', (req, res) => {
  res.send('Bot is running and awake!');
});

// ✅ Запускаем веб-сервер ДО всего остального
const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
  console.log(`🌐 Веб-сервер запущен на порту ${PORT}`);
  console.log(`🔗 URL: https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.replit.co`);
});

// 🤖 Создаём клиента бота
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Message, Partials.Channel, Partials.User]
});

// 🔁 BUTTON TO CHANNEL MAPPING
const buttonToChannel = {
  buy_gold_everlook: '1408878060362797216', // #gold-everlook
  buy_boost_everlook: '1408878034488000592', // #boost-everlook
  buy_gold_firemaw: '1408878060362797216',
  buy_boost_firemaw: '1408878126506967232',
  buy_gold_venoxis: '1408878060362797216',
  buy_boost_venoxis: '1408929614608470129'
};

// 🏷️ SERVICE NAMES (ENGLISH)
const serviceNames = {
  buy_gold_everlook: 'Buy Gold Everlook',
  buy_boost_everlook: 'Buy Boost Everlook',
  buy_gold_firemaw: 'Buy Gold Firemaw',
  buy_boost_firemaw: 'Buy Boost Firemaw',
  buy_gold_venoxis: 'Buy Gold Venoxis',
  buy_boost_venoxis: 'Buy Boost Venoxis'
};

// 🧩 TICKET DATA STORAGE
const ticketData = new Map();

// 📢 КАНАЛ ДЛЯ ЛОГОВ
const LOG_CHANNEL_ID = '1408917313570476072'; // ← ID вашего #ticket-logs
let logChannel = null;

// ✅ Авторизуем бота сразу после запуска сервера
client.login(process.env.BOT_TOKEN);

// 🚀 После запуска бота
client.once('ready', async () => {
  console.log(`✅ Bot is running: ${client.user.tag}`);

  // 🔁 Находим канал логов
  logChannel = client.channels.cache.get(LOG_CHANNEL_ID);
  if (!logChannel) {
    console.warn('⚠️ Log channel not found. Check the ID.');
  }

  const mainChannelId = '1408917059743518771'; // Channel with buttons
  const mainChannel = client.channels.cache.get(mainChannelId);

  if (!mainChannel) {
    console.error('❌ Button channel not found');
    return;
  }

  const embed = new EmbedBuilder()
    .setTitle('🛒 WoW Classic: Gold & Boost Services')
    .setDescription(`**WoW Sanctuary Service**\n\n**🧙‍♂️ Gold? Boost? Delivered in two clicks**

You're in the right place.  
We'll deliver gold faster than you can say "Pandaria".

**Choose service:**  
→ Buy Gold (Crypto only)  
→ Order Level Boost (Gold & Crypto)

Ready to start? Click the button below!`)
    .setImage('https://files.catbox.moe/74h7ob.gif')
    .setColor(0xFFD700)
    .setFooter({ text: 'Click a button to start' });

  const row1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('buy_gold_everlook').setLabel('💰Buy Gold Everlook').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('buy_boost_everlook').setLabel('🚀Buy Boost Everlook').setStyle(ButtonStyle.Primary)
  );

  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('buy_gold_firemaw').setLabel('💰Buy Gold Firemaw').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('buy_boost_firemaw').setLabel('🚀Buy Boost Firemaw').setStyle(ButtonStyle.Primary)
  );

  const row3 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('buy_gold_venoxis').setLabel('💰Buy Gold Venoxis').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('buy_boost_venoxis').setLabel('🚀Buy Boost Venoxis').setStyle(ButtonStyle.Primary)
  );

  await mainChannel.send({ embeds: [embed], components: [row1, row2, row3] });
  console.log('📩 Message with buttons sent!');
});

// 🎟️ 1. Кнопка → Открытие формы
client.on('interactionCreate', async interaction => {
  if (!interaction.isButton()) return;

  const { customId } = interaction;

  if (!serviceNames[customId]) return;

  const targetChannelId = buttonToChannel[customId];
  const targetChannel = client.channels.cache.get(targetChannelId);

  if (!targetChannel) {
    await interaction.reply({
      content: '❌ Target channel not found.',
      ephemeral: true
    });
    return;
  }

  const isGold = customId.includes('gold');
  const isBoost = customId.includes('boost');

  const modal = new ModalBuilder()
    .setCustomId(`modal_${customId}`)
    .setTitle(isGold ? 'Buy Gold' : 'Boost Service');

  const nickInput = new TextInputBuilder()
    .setCustomId('nick')
    .setLabel('1. Your in-game nickname')
    .setStyle(TextInputStyle.Short)
    .setRequired(true);

  const secondInput = new TextInputBuilder()
    .setCustomId(isGold ? 'amount' : 'hours')
    .setLabel(isGold ? '2. Amount of gold (in thousands)' : '2. Number of hours')
    .setStyle(TextInputStyle.Short)
    .setPlaceholder(isGold ? 'e.g. 10k, 20k' : 'e.g. 5, 10, 20')
    .setRequired(true);

  const firstRow = new ActionRowBuilder().addComponents(nickInput);
  const secondRow = new ActionRowBuilder().addComponents(secondInput);

  modal.addComponents(firstRow, secondRow);

  if (isGold) {
    const paymentInput = new TextInputBuilder()
      .setCustomId('payment_method')
      .setLabel('3. Payment method')
      .setStyle(TextInputStyle.Short)
      .setPlaceholder('e.g. Crypto, Sberbank, Binance Pay')
      .setRequired(true);

    const thirdRow = new ActionRowBuilder().addComponents(paymentInput);
    modal.addComponents(thirdRow);
  }

  try {
    await interaction.showModal(modal);
  } catch (err) {
    if (!interaction.replied) {
      await interaction.reply({
        content: '❌ Could not open form. Try again.',
        ephemeral: true
      });
    }
    console.error('Error showing modal:', err);
  }
});

// 🎟️ 2. Форма отправлена → Создание тикета
client.on('interactionCreate', async interaction => {
  if (!interaction.isModalSubmit()) return;

  const modalCustomId = interaction.customId;

  if (!modalCustomId.startsWith('modal_')) return;

  const originalCustomId = modalCustomId.replace('modal_', '');
  const isGold = originalCustomId.includes('gold');
  const isBoost = originalCustomId.includes('boost');

  const nick = interaction.fields.getTextInputValue('nick');

  const value = isGold 
    ? interaction.fields.getTextInputValue('amount') 
    : interaction.fields.getTextInputValue('hours');

  const type = isGold ? 'gold' : 'boost';
  const paymentMethod = isGold ? interaction.fields.getTextInputValue('payment_method') : null;

  const targetChannelId = buttonToChannel[originalCustomId];
  const targetChannel = client.channels.cache.get(targetChannelId);

  if (!targetChannel) {
    await interaction.reply({
      content: '❌ Error: Target channel not found.',
      ephemeral: true
    });
    return;
  }

  const ticketId = Date.now();
  ticketData.set(ticketId, {
    userId: interaction.user.id,
    userName: interaction.user.username,
    service: serviceNames[originalCustomId],
    nick,
    value,
    type,
    paymentMethod: isGold ? paymentMethod : null,
    originalChannel: targetChannel.id,
    timestamp: new Date().toLocaleString()
  });

  const embed = new EmbedBuilder()
    .setTitle(`📩 New Request: ${serviceNames[originalCustomId]}`)
    .addFields(
      { name: 'User', value: `<@${interaction.user.id}>` },
      { name: 'Nickname', value: nick },
      { name: 'Amount', value: value },
      ...(isGold ? [{ name: 'Payment Method', value: paymentMethod }] : []),
      { name: 'Date', value: new Date().toLocaleString() }
    )
    .setColor(0x0099FF);

  const acceptButton = new ButtonBuilder()
    .setCustomId(`accept_ticket_${ticketId}`)
    .setLabel('✅ Accept Ticket')
    .setStyle(ButtonStyle.Success);

  const row = new ActionRowBuilder().addComponents(acceptButton);
  await targetChannel.send({ embeds: [embed], components: [row] });

  await interaction.reply({
    content: `✅ Your request has been submitted! Awaiting confirmation.`,
    ephemeral: true
  });

  // ✅ ЛОГ: Тикет открыт
  if (logChannel) {
    const logEmbed = new EmbedBuilder()
      .setTitle('📥 Ticket Opened')
      .addFields(
        { name: 'User', value: `<@${interaction.user.id}>` },
        { name: 'Service', value: serviceNames[originalCustomId] },
        { name: 'Channel', value: `<#${targetChannel.id}>` },
        { name: 'Time', value: new Date().toLocaleString() }
      )
      .setColor(0x0099FF)
      .setTimestamp();

    await logChannel.send({ embeds: [logEmbed] });
  }
});

// 🎟️ 3. Принять тикет и закрыть
client.on('interactionCreate', async interaction => {
  if (!interaction.isButton()) return;

  const { customId } = interaction;

  // ✅ Accept ticket
  if (customId.startsWith('accept_ticket_')) {
    const ticketId = customId.split('_')[2];
    const data = ticketData.get(parseInt(ticketId));

    if (!data) {
      await interaction.reply({
        content: '❌ Ticket data lost.',
        ephemeral: true
      });
      return;
    }

    try {
      const channelName = `ticket-${data.userName.toLowerCase()}`;
      const privateChannel = await interaction.guild.channels.create({
        name: channelName,
        type: 0,
        permissionOverwrites: [
          { id: interaction.guild.id, deny: ['ViewChannel'] },
          { id: data.userId, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory'] },
          { id: interaction.user.id, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory', 'ManageChannels'] }
        ]
      });

      const embed = new EmbedBuilder()
        .setTitle(`🟢 Ticket Accepted: ${data.service}`)
        .addFields(
          { name: 'Buyer', value: `<@${data.userId}>` },
          { name: 'Executor', value: `<@${interaction.user.id}>` },
          { name: 'Nickname', value: data.nick },
          { name: 'Amount', value: data.value },
          ...(data.type === 'gold' && data.paymentMethod
            ? [{ name: 'Payment Method', value: data.paymentMethod }]
            : []),
          { name: 'Type', value: data.type === 'gold' ? 'Gold' : 'Boost' },
          { name: 'Date', value: data.timestamp }
        )
        .setColor(0x00FF00)
        .setTimestamp();

      const closeButton = new ButtonBuilder()
        .setCustomId('close_ticket')
        .setLabel('🔒 Close Ticket')
        .setStyle(ButtonStyle.Danger);

      const row = new ActionRowBuilder().addComponents(closeButton);
      await privateChannel.send({
        content: `Hello, <@${data.userId}> and <@${interaction.user.id}>! This chat is created for your order.`,
        embeds: [embed],
        components: [row]
      });

      await interaction.update({
        content: `✅ Ticket accepted by <@${interaction.user.id}>.\n💬 Chat created: ${privateChannel}`,
        components: []
      });

      ticketData.set(parseInt(ticketId), {
        ...data,
        executorId: interaction.user.id,
        privateChannelId: privateChannel.id
      });

      // 📩 Notify buyer
      const chatUrl = `https://discord.com/channels/${interaction.guild.id}/${privateChannel.id}`;
      await interaction.followUp({
        content: `✅ **Your ticket has been accepted!**\nExecutor has accepted your request.\n👉 [**Go to chat**](${chatUrl})`,
        ephemeral: true
      });

      // ✅ ЛОГ: Тикет принят
      if (logChannel) {
        const logEmbed = new EmbedBuilder()
          .setTitle('✅ Ticket Accepted')
          .addFields(
            { name: 'Executor', value: `<@${interaction.user.id}>` },
            { name: 'Buyer', value: `<@${data.userId}>` },
            { name: 'Service', value: data.service },
            { name: 'Private Chat', value: `<#${privateChannel.id}>` },
            { name: 'Time', value: new Date().toLocaleString() }
          )
          .setColor(0x00FF00)
          .setTimestamp();

        await logChannel.send({ embeds: [logEmbed] });
      }

    } catch (err) {
      console.error(err);
      await interaction.reply({
        content: '❌ Error creating chat.',
        ephemeral: true
      });
    }
  }

  // 🔒 Close ticket
  if (customId === 'close_ticket') {
    const ticket = [...ticketData.values()].find(t => t.privateChannelId === interaction.channel.id);
    if (!ticket) {
      await interaction.reply({ content: '❌ Ticket data not found.', ephemeral: true });
      return;
    }

    if (interaction.user.id !== ticket.executorId) {
      await interaction.reply({ content: '❌ Only the executor can close this ticket.', ephemeral: true });
      return;
    }

    const confirmEmbed = new EmbedBuilder()
      .setTitle('🔒 Close Ticket')
      .setDescription('Are you sure you want to close this ticket?')
      .setColor(0xFF0000);

    const confirmButton = new ButtonBuilder()
      .setCustomId('confirm_close')
      .setLabel('Yes, delete')
      .setStyle(ButtonStyle.Danger);

    const cancelButton = new ButtonBuilder()
      .setCustomId('cancel_close')
      .setLabel('Cancel')
      .setStyle(ButtonStyle.Secondary);

    const row = new ActionRowBuilder().addComponents(confirmButton, cancelButton);
    await interaction.reply({ embeds: [confirmEmbed], components: [row], ephemeral: true });
  }

  if (customId === 'confirm_close') {
    await interaction.message.delete().catch(() => {});
    await interaction.channel.send('🔒 Ticket closed. This channel will be deleted.');

    // ✅ ЛОГ: Тикет закрыт
    if (logChannel) {
      const logEmbed = new EmbedBuilder()
        .setTitle('🔒 Ticket Closed')
        .addFields(
          { name: 'Closed by', value: `<@${interaction.user.id}>` },
          { name: 'Chat', value: `<#${interaction.channel.id}>` },
          { name: 'Time', value: new Date().toLocaleString() }
        )
        .setColor(0xFF0000)
        .setTimestamp();

      await logChannel.send({ embeds: [logEmbed] });
    }

    setTimeout(() => interaction.channel.delete().catch(console.error), 3000);
  }

  if (customId === 'cancel_close') {
    await interaction.message.delete().catch(() => {});
    await interaction.followUp({ content: '❌ Closing canceled.', ephemeral: true });
  }
});

// ❌ Лог ошибок
client.on('error', async (err) => {
  console.error('Bot Error:', err);
  if (logChannel) {
    await logChannel.send({
      content: '❌ **Bot Error**\n```js\n' + err.stack.slice(0, 1500) + '\n```'
    });
  }
});

// 📥 Логирование новых сообщений в тикетах
client.on('messageCreate', async message => {
  if (message.author.bot) return;
  if (!message.channel.name?.startsWith('ticket-')) return;
  if (!logChannel) return;

  const logEmbed = new EmbedBuilder()
    .setTitle('💬 Сообщение в тикете')
    .setDescription(message.content || '*Пустое сообщение*')
    .addFields(
      { name: 'От', value: `<@${message.author.id}>` },
      { name: 'Канал', value: `<#${message.channel.id}>` },
      { name: 'Ссылка', value: `[Перейти к сообщению](https://discord.com/channels/${message.guild.id}/${message.channel.id}/${message.id})` }
    )
    .setColor(0x7289DA)
    .setTimestamp();

  if (message.attachments.size > 0) {
    const attachment = message.attachments.first();
    logEmbed.addFields({ name: 'Вложение', value: `[Скачать файл](${attachment.url})` });
    if (attachment.contentType?.startsWith('image/')) {
      logEmbed.setImage(attachment.url);
    }
  }

  try {
    await logChannel.send({ embeds: [logEmbed] });
  } catch (err) {
    console.error('❌ Не удалось отправить лог сообщения:', err);
  }
});

// 🗑️ Логирование удалённых сообщений
client.on('messageDelete', async message => {
  if (message.author?.bot) return;
  if (!message.channel || !message.channel.name?.startsWith('ticket-')) return;
  if (!logChannel) return;

  const deletedEmbed = new EmbedBuilder()
    .setTitle('🗑️ Сообщение удалено')
    .setDescription(message.content || '*Текст сообщения пуст или недоступен*')
    .addFields(
      { name: 'Автор', value: message.author ? `<@${message.author.id}>` : 'Неизвестно' },
      { name: 'Канал', value: `<#${message.channel.id}>` },
      { name: 'Время удаления', value: new Date().toLocaleString() }
    )
    .setColor(0xFF4444)
    .setTimestamp();

  if (message.attachments.size > 0) {
    const attachment = message.attachments.first();
    deletedEmbed.addFields({ name: 'Удалённое вложение', value: `[Файл](${attachment.url})` });
  }

  try {
    await logChannel.send({ embeds: [deletedEmbed] });
  } catch (err) {
    console.error('❌ Не удалось отправить лог удалённого сообщения:', err);
  }
});