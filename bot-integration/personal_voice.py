"""Optional CloudTIX FastAPI router for a single private voice dashboard.

This file does nothing until copied into bot/api/routes/personal_voice.py
and registered on api_app. No bot token or user token is exposed here.
"""
from __future__ import annotations

import os
from typing import Literal

import discord
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from api.dependencies import get_bot, run_on_bot_loop

router = APIRouter()


class VoiceAction(BaseModel):
    action: Literal["move", "mute", "unmute", "disconnect"]
    channel_id: str | None = None


def authorized(request: Request, bot, guild_id: int):
    owner = os.getenv("PERSONAL_VOICE_OWNER_ID", "").strip()
    target = os.getenv("PERSONAL_VOICE_GUILD_ID", "").strip()
    if not owner or not target:
        raise HTTPException(503, "Privates Voice-Dashboard ist nicht eingerichtet.")
    claim = getattr(request.state, "trusted_actor", None)
    if not claim or claim.get("service") != "bff" or str(claim.get("actor")) != owner:
        raise HTTPException(403, "Nicht autorisiert.")
    if str(guild_id) != target:
        raise HTTPException(404, "Server nicht gefunden.")
    guild = bot.get_guild(guild_id)
    if guild is None:
        raise HTTPException(503, "CloudTIX ist auf dem Server nicht bereit.")
    return guild


def voice_snapshot(guild):
    channels = []
    for channel in sorted(guild.voice_channels, key=lambda c: (c.category.position if c.category else -1, c.position)):
        if not guild.me or not channel.permissions_for(guild.me).view_channel:
            continue
        members = []
        for member in channel.members:
            voice = member.voice
            members.append({
                "id": str(member.id),
                "name": member.display_name,
                "username": member.name,
                "avatar": str(member.display_avatar.url),
                "muted": bool(voice and (voice.mute or voice.self_mute)),
                "server_muted": bool(voice and voice.mute),
                "deafened": bool(voice and (voice.deaf or voice.self_deaf)),
                "bot": member.bot,
            })
        channels.append({
            "id": str(channel.id),
            "name": channel.name,
            "category": channel.category.name if channel.category else None,
            "members": members,
        })
    return {"guild":{"id":str(guild.id),"name":guild.name},"channels":channels}


@router.get("/{guild_id}")
async def get_voice(guild_id:int, request:Request, bot=Depends(get_bot)):
    async def read():
        return voice_snapshot(authorized(request, bot, guild_id))
    return await run_on_bot_loop(read(), timeout=12)


@router.post("/{guild_id}/members/{member_id}")
async def change_voice(guild_id:int, member_id:int, action:VoiceAction, request:Request, bot=Depends(get_bot)):
    async def perform():
        guild = authorized(request, bot, guild_id)
        member = guild.get_member(member_id)
        if member is None or member.voice is None or member.voice.channel is None:
            raise HTTPException(404,"Mitglied ist nicht in einem Sprachkanal.")
        me = guild.me
        if me is None:
            raise HTTPException(503,"Bot nicht bereit.")
        try:
            if action.action == "move":
                if not me.guild_permissions.move_members:
                    raise HTTPException(403,"CloudTIX benötigt Mitglieder verschieben.")
                if not action.channel_id or not action.channel_id.isdecimal():
                    raise HTTPException(422,"Zielkanal fehlt.")
                destination = guild.get_channel(int(action.channel_id))
                if not isinstance(destination, discord.VoiceChannel):
                    raise HTTPException(404,"Ziel-Sprachkanal nicht gefunden.")
                perms = destination.permissions_for(me)
                if not perms.view_channel or not perms.connect:
                    raise HTTPException(403,"CloudTIX darf den Zielkanal nicht nutzen.")
                await member.move_to(destination, reason="Privates CloudTIX Voice-Dashboard")
            elif action.action == "disconnect":
                if not me.guild_permissions.move_members:
                    raise HTTPException(403,"CloudTIX benötigt Mitglieder verschieben.")
                await member.move_to(None, reason="Privates CloudTIX Voice-Dashboard")
            else:
                if not me.guild_permissions.mute_members:
                    raise HTTPException(403,"CloudTIX benötigt Mitglieder stummschalten.")
                await member.edit(mute=action.action == "mute", reason="Privates CloudTIX Voice-Dashboard")
        except discord.Forbidden:
            raise HTTPException(403,"Discord verweigert dem Bot diese Aktion.") from None
        except discord.HTTPException:
            raise HTTPException(502,"Discord konnte die Aktion nicht durchführen.") from None
        return {"ok": True, "action":action.action, "member_id":str(member.id)}
    return await run_on_bot_loop(perform(), timeout=15)
