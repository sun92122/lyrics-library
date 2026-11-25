import { getCollection } from "astro:content";
import type { APIRoute, GetStaticPaths } from "astro";

export const getStaticPaths: GetStaticPaths = async () => {
  const songs = await getCollection("songs");
  return songs.map((song) => ({
    params: { id: song.id },
    props: { song: song.data },
  }));
};

export const GET: APIRoute = async ({ props }) => {
  return new Response(JSON.stringify(props.song), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
    },
  });
};
