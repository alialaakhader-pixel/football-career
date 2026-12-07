# press conference (cp11.js) - measured room facts
Room glb assets/rooms/meeting.glb, 6.11 x 3.08 x 4.15, min x -3.06, z -2.06.
Chairs mesh "chairs_lod1" is ONE merged mesh (cannot hide individual chairs).
Measured chair centres (world, room at origin):
  far row  z = -0.90 : x = -0.85, 0.00, 0.70, 1.55
  near row z = +0.90 : x = -0.85, 0.00, 0.70, 1.55
  end chair          : x = +2.35, z = 0.00
Seat top ~0.455 (backrest top 0.88).
=> journalists sit on the far row, player on near row at x=-0.10 z=0.90, club man on the end chair.
   That fills the empty chairs and puts the press in frame.

Open items from parent (do all before reporting):
1. journalists seated in frame on the far row
2. wordmark reads whole from the wide camera (type inside the central ~2 m, or wall wrap)
3. idle life: blink, small head sway, hands shifting
4. white box at right edge gone (it is part of meeting-room_mesh_lod1, so frame it out)
5. empty chairs gone (covered by 1)
6. live end-to-end: career on live URL -> match -> conference -> frames from that path
