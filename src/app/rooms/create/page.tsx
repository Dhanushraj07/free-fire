"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { useRouter } from "next/navigation"
import { CalendarIcon, Gamepad2, Lock, MapPin, PlusCircle, BarChart3, Users, User, Swords, Mic } from "lucide-react"
import { format } from "date-fns"
import { collection, serverTimestamp } from 'firebase/firestore';

import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import { useUser, useFirestore, addDocumentNonBlocking } from "@/firebase"
import { useEffect } from "react"
import { Slider } from "@/components/ui/slider"

const formSchema = z.object({
  gameName: z.string().min(2, { message: "Game name must be at least 2 characters." }),
  roomId: z.string().min(4, { message: "Room ID must be at least 4 characters." }),
  matchType: z.enum(["Solo", "Duo", "Squad"], { required_error: "You need to select a match type." }),
  region: z.string({ required_error: "Please select a region." }),
  skillLevel: z.string({ required_error: "Please select a skill level." }),
  startTime: z.date({ required_error: "A start date and time is required." }),
  roomPassword: z.string().min(6, { message: "Password must be at least 6 characters." }),
  maxParticipants: z.number().min(2).max(100),
  voiceChatEnabled: z.boolean().default(false),
})

export default function CreateRoomPage() {
  const router = useRouter()
  const { toast } = useToast()
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      gameName: "Free Fire",
      roomId: "",
      roomPassword: "",
      maxParticipants: 16,
      voiceChatEnabled: true,
    },
  })

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);


  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!firestore || !user) {
        toast({
            title: "Error",
            description: "You must be logged in to create a room.",
            variant: "destructive"
        });
        return;
    }

    const roomData = {
        ...values,
        userId: user.uid,
        participants: [user.uid],
        createdAt: serverTimestamp(),
        startTime: values.startTime.toISOString(),
        password: values.roomPassword,
    };
    
    try {
        const docRef = await addDocumentNonBlocking(collection(firestore, 'roomMatches'), roomData);
        toast({
          title: "Room Created!",
          description: "Your room has been successfully created and is now listed.",
        })
        router.push(`/rooms/${docRef.id}`);
    } catch (error) {
        toast({
            title: "Failed to create room",
            description: "An error occurred while creating the room. Please try again.",
            variant: "destructive"
        })
    }
  }

  if (isUserLoading || !user) {
    return <div className="container mx-auto max-w-2xl px-4 py-12">Loading...</div>;
  }

  return (
    <div className="container mx-auto max-w-2xl px-4 py-12">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-foreground">Create a New Room Match</h1>
        <p className="mt-2 text-muted-foreground">Fill out the details below to set up your match.</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <div className="space-y-4 p-8 border rounded-lg bg-card">
            <FormField
              control={form.control}
              name="gameName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Game Name</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Gamepad2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input placeholder="e.g., Free Fire" {...field} className="pl-10" />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="roomId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Room ID</FormLabel>
                   <FormControl>
                    <div className="relative">
                      <Swords className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input placeholder="Enter the in-game Room ID" {...field} className="pl-10" />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="roomPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Room Password</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input type="password" placeholder="Enter a secure password" {...field} className="pl-10" />
                    </div>
                  </FormControl>
                  <FormDescription>This will be securely shared with accepted players only.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="space-y-4 p-8 border rounded-lg bg-card">
            <FormField
              control={form.control}
              name="matchType"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>Match Type</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="flex flex-col sm:flex-row gap-4"
                    >
                      <FormItem className="flex-1">
                        <FormControl>
                          <RadioGroupItem value="Solo" className="sr-only" />
                        </FormControl>
                        <FormLabel className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 font-normal hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                          <User className="mb-3 h-6 w-6" />
                          Solo
                        </FormLabel>
                      </FormItem>
                      <FormItem className="flex-1">
                        <FormControl>
                          <RadioGroupItem value="Duo" className="sr-only" />
                        </FormControl>
                        <FormLabel className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 font-normal hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                          <Users className="mb-3 h-6 w-6" />
                          Duo
                        </FormLabel>
                      </FormItem>
                       <FormItem className="flex-1">
                        <FormControl>
                          <RadioGroupItem value="Squad" className="sr-only" />
                        </FormControl>
                        <FormLabel className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 font-normal hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                          <Users className="mb-3 h-6 w-6" />
                          Squad
                        </FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="region"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Region</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                           <MapPin className="mr-2 h-4 w-4 text-muted-foreground" />
                          <SelectValue placeholder="Select a region" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="North America">North America</SelectItem>
                        <SelectItem value="Europe">Europe</SelectItem>
                        <SelectItem value="Asia">Asia</SelectItem>
                        <SelectItem value="South America">South America</SelectItem>
                        <SelectItem value="Oceania">Oceania</SelectItem>
                        <SelectItem value="Global">Global</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="skillLevel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Skill Level</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <BarChart3 className="mr-2 h-4 w-4 text-muted-foreground" />
                          <SelectValue placeholder="Select a skill level" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Beginner">Beginner</SelectItem>
                        <SelectItem value="Intermediate">Intermediate</SelectItem>
                        <SelectItem value="Advanced">Advanced</SelectItem>
                        <SelectItem value="Pro">Pro</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="startTime"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Start Time</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP HH:mm")
                          ) : (
                            <span>Pick a date and time</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) =>
                          date < new Date() || date > new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                        }
                        initialFocus
                      />
                      <div className="p-3 border-t border-border">
                        <Input 
                            type="time" 
                            onChange={(e) => {
                                const [hours, minutes] = e.target.value.split(':').map(Number);
                                const newDate = field.value ? new Date(field.value) : new Date();
                                newDate.setHours(hours, minutes);
                                field.onChange(newDate);
                            }}
                        />
                      </div>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="maxParticipants"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Max Participants - {field.value}</FormLabel>
                  <FormControl>
                    <Slider
                      min={2}
                      max={100}
                      step={1}
                      defaultValue={[field.value]}
                      onValueChange={(value) => field.onChange(value[0])}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="voiceChatEnabled"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base flex items-center">
                      <Mic className="mr-2 h-4 w-4" />
                      Enable Voice Chat
                    </FormLabel>
                    <FormDescription>
                      Allow players to use voice chat in the room.
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>

          <Button type="submit" size="lg" className="w-full">
            <PlusCircle className="mr-2 h-5 w-5" />
            Create Room
          </Button>
        </form>
      </Form>
    </div>
  )
}
